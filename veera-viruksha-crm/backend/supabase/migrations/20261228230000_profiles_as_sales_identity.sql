begin;

drop trigger if exists line_assignment_sync_agent_route on public.line_assignments;
drop function if exists public.sync_agent_route_from_line_assignment();

drop function if exists public.issue_stock(uuid, jsonb);
drop function if exists public.submit_visit(uuid, uuid, timestamptz, jsonb, numeric, numeric);
drop function if exists public.settle_agent_day(uuid, date, numeric);

do $$
declare
  v_constraint record;
begin
  if exists (select 1 from public.agents where profile_id is null) then
    raise exception 'Every sales stock owner must be linked to a profile before this migration.';
  end if;

  if exists (
    select profile_id
    from public.agents
    group by profile_id
    having count(*) > 1
  ) then
    raise exception 'Each sales profile must map to only one stock owner.';
  end if;

  for v_constraint in
    select conrelid::regclass as table_name, conname
    from pg_constraint
    where contype = 'f'
      and confrelid = 'public.agents'::regclass
  loop
    execute format('alter table %s drop constraint %I', v_constraint.table_name, v_constraint.conname);
  end loop;
end
$$;

update public.agent_stock stock
set agent_id = person.profile_id
from public.agents person
where stock.agent_id = person.id;

update public.stock_ledger ledger
set agent_id = person.profile_id
from public.agents person
where ledger.agent_id = person.id;

update public.visits visit
set agent_id = person.profile_id
from public.agents person
where visit.agent_id = person.id;

update public.agent_settlements settlement
set agent_id = person.profile_id
from public.agents person
where settlement.agent_id = person.id;

alter table public.agent_stock rename to profile_stock;
alter table public.profile_stock rename column agent_id to profile_id;
alter table public.profile_stock rename constraint agent_stock_pkey to profile_stock_pkey;
alter table public.profile_stock
  rename constraint agent_stock_product_id_fkey
  to profile_stock_product_id_fkey;
alter table public.profile_stock
  add constraint profile_stock_profile_id_fkey
  foreign key (profile_id) references public.profiles(id) on delete cascade;

alter table public.stock_ledger rename column agent_id to profile_id;
alter table public.stock_ledger
  add constraint stock_ledger_profile_id_fkey
  foreign key (profile_id) references public.profiles(id);

alter table public.visits rename column agent_id to profile_id;
alter table public.visits
  add constraint visits_profile_id_fkey
  foreign key (profile_id) references public.profiles(id);

alter table public.agent_settlements rename to profile_settlements;
alter table public.profile_settlements rename column agent_id to profile_id;
alter table public.profile_settlements
  rename constraint agent_settlements_pkey
  to profile_settlements_pkey;
alter table public.profile_settlements
  rename constraint agent_settlements_agent_id_settlement_day_key
  to profile_settlements_profile_id_settlement_day_key;
alter table public.profile_settlements
  add constraint profile_settlements_profile_id_fkey
  foreign key (profile_id) references public.profiles(id);

drop policy if exists "head office read agent stock" on public.profile_stock;
create policy "head office read profile stock"
on public.profile_stock for select to authenticated
using (public.is_head_office_user());

drop policy if exists "sales agents read own line assignment" on public.line_assignments;
create policy "sales profiles read own line assignment"
on public.line_assignments for select to authenticated
using (
  profile_id = auth.uid()
  and exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active
      and left(role::text, 6) = 'sales_'
  )
);

grant select on table public.profile_stock to authenticated;
grant select on table public.stock_ledger to authenticated;
grant select on table public.profile_settlements to authenticated;

drop table public.agents;

create function public.issue_stock(p_profile_id uuid, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_product uuid;
  v_qty integer;
  v_issue uuid := gen_random_uuid();
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = p_profile_id
      and active
      and left(role::text, 6) = 'sales_'
  ) then
    raise exception 'profile must be an active sales profile';
  end if;

  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'items must be an array';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'at least one item is required';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    if v_product is null or v_qty is null or v_qty <= 0 then
      raise exception 'product and positive quantity are required';
    end if;

    update public.inventory
    set quantity = quantity - v_qty, updated_at = now()
    where product_id = v_product
      and quantity >= v_qty;
    if not found then
      raise exception 'insufficient central inventory';
    end if;

    insert into public.profile_stock(profile_id, product_id, quantity)
    values (p_profile_id, v_product, v_qty)
    on conflict (profile_id, product_id)
    do update set
      quantity = public.profile_stock.quantity + excluded.quantity,
      updated_at = now();

    insert into public.stock_ledger(profile_id, product_id, quantity_delta, transaction_type, reference_id, created_by)
    values (p_profile_id, v_product, v_qty, 'issue', v_issue, auth.uid());
  end loop;

  return v_issue;
end;
$$;

create function public.submit_visit(
  p_profile_id uuid,
  p_shop_id uuid,
  p_visit_at timestamptz,
  p_items jsonb,
  p_cash_paid numeric default 0,
  p_upi_paid numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_visit uuid := gen_random_uuid();
  v_item jsonb;
  v_product uuid;
  v_qty integer;
  v_free integer;
  v_actor_role text;
  v_target_role text;
begin
  select role::text into v_actor_role
  from public.profiles
  where id = auth.uid()
    and active;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select role::text into v_target_role
  from public.profiles
  where id = p_profile_id
    and active;
  if not found or left(v_target_role, 6) <> 'sales_' then
    raise exception 'profile must be an active sales profile';
  end if;

  if v_actor_role not in ('head_office_admin', 'sales_manager') then
    if left(v_actor_role, 6) <> 'sales_' or p_profile_id <> auth.uid() then
      raise exception 'forbidden' using errcode = '42501';
    end if;
  end if;

  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'items must be an array';
  end if;

  insert into public.visits(id, profile_id, shop_id, visit_at, cash_paid, upi_paid, status)
  values (v_visit, p_profile_id, p_shop_id, coalesce(p_visit_at, now()), p_cash_paid, p_upi_paid, 'pending');

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    v_product := (v_item->>'product_id')::uuid;
    v_qty := coalesce((v_item->>'qty')::integer, 0);
    v_free := coalesce((v_item->>'free_qty')::integer, 0);
    if v_qty < 0 or v_free < 0 then
      raise exception 'quantities cannot be negative';
    end if;

    update public.profile_stock
    set quantity = quantity - v_qty, updated_at = now()
    where profile_id = p_profile_id
      and product_id = v_product
      and quantity >= v_qty;
    if not found then
      raise exception 'insufficient profile stock';
    end if;

    insert into public.visit_items(visit_id, product_id, qty, free_qty)
    values (v_visit, v_product, v_qty, v_free);

    insert into public.stock_ledger(profile_id, product_id, quantity_delta, transaction_type, reference_id, created_by)
    values (p_profile_id, v_product, -v_qty, 'visit', v_visit, auth.uid());
  end loop;

  return v_visit;
end;
$$;

create function public.settle_profile_day(p_profile_id uuid, p_settlement_day date, p_amount numeric)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if p_settlement_day is null or p_amount is null or p_amount < 0 then
    raise exception 'invalid settlement';
  end if;
  if not exists (
    select 1 from public.profiles
    where id = p_profile_id
      and left(role::text, 6) = 'sales_'
  ) then
    raise exception 'profile must have a sales role';
  end if;

  insert into public.profile_settlements(profile_id, settlement_day, amount, status, settled_by, settled_at)
  values (p_profile_id, p_settlement_day, p_amount, 'settled', auth.uid(), now())
  on conflict (profile_id, settlement_day)
  do update set
    amount = excluded.amount,
    status = 'settled',
    settled_by = auth.uid(),
    settled_at = now()
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.issue_stock(uuid, jsonb) from public, anon;
revoke all on function public.submit_visit(uuid, uuid, timestamptz, jsonb, numeric, numeric) from public, anon;
revoke all on function public.settle_profile_day(uuid, date, numeric) from public, anon;
grant execute on function public.issue_stock(uuid, jsonb) to authenticated;
grant execute on function public.submit_visit(uuid, uuid, timestamptz, jsonb, numeric, numeric) to authenticated;
grant execute on function public.settle_profile_day(uuid, date, numeric) to authenticated;

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise exception 'Supabase realtime publication is not available.';
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'profile_stock'
  ) then
    alter publication supabase_realtime add table public.profile_stock;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'inventory'
  ) then
    alter publication supabase_realtime add table public.inventory;
  end if;
end
$$;

commit;

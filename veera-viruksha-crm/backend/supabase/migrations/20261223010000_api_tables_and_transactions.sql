create table public.agent_stock (
  agent_id uuid not null references public.agents(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (agent_id, product_id)
);

create table public.stock_ledger (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid references public.agents(id),
  product_id uuid not null references public.products(id),
  quantity_delta integer not null,
  transaction_type text not null,
  reference_id uuid,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id),
  shop_id uuid not null references public.shops(id),
  visit_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  cash_paid numeric(14,2) not null default 0,
  upi_paid numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.visit_items (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null references public.visits(id) on delete cascade,
  product_id uuid not null references public.products(id),
  qty integer not null check (qty >= 0),
  free_qty integer not null default 0 check (free_qty >= 0)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid references public.visits(id),
  amount numeric(14,2) not null check (amount >= 0),
  method text not null check (method in ('cash','upi')),
  reference text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.agent_settlements (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(id),
  settlement_day date not null,
  amount numeric(14,2) not null check (amount >= 0),
  status text not null default 'pending',
  settled_by uuid references auth.users(id),
  settled_at timestamptz,
  unique (agent_id, settlement_day)
);

alter table public.agent_stock enable row level security;
alter table public.stock_ledger enable row level security;
alter table public.visits enable row level security;
alter table public.visit_items enable row level security;
alter table public.payments enable row level security;
alter table public.agent_settlements enable row level security;

create or replace function public.current_profile_role()
returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.issue_stock(p_agent_id uuid, p_items jsonb)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_item jsonb;
  v_product uuid;
  v_qty integer;
  v_issue uuid := gen_random_uuid();
begin
  if public.current_profile_role() not in ('head_office_admin','sales_manager') then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product := (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::integer;
    if v_qty <= 0 then raise exception 'quantity must be positive'; end if;
    if (select quantity from public.inventory where product_id = v_product) is null
       or (select quantity from public.inventory where product_id = v_product) < v_qty then
      raise exception 'insufficient central inventory';
    end if;

    update public.inventory set quantity = quantity - v_qty, updated_at = now()
    where product_id = v_product;
    insert into public.agent_stock(agent_id,product_id,quantity)
    values (p_agent_id,v_product,v_qty)
    on conflict (agent_id,product_id) do update set quantity = public.agent_stock.quantity + excluded.quantity, updated_at = now();
    insert into public.stock_ledger(agent_id,product_id,quantity_delta,transaction_type,reference_id,created_by)
    values (p_agent_id,v_product,v_qty,'issue',v_issue,auth.uid());
  end loop;
  return v_issue;
end;
$$;

create or replace function public.submit_visit(p_agent_id uuid, p_shop_id uuid, p_visit_at timestamptz, p_items jsonb, p_cash_paid numeric default 0, p_upi_paid numeric default 0)
returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  v_visit uuid := gen_random_uuid();
  v_item jsonb;
  v_product uuid;
  v_qty integer;
  v_free integer;
begin
  if public.current_profile_role() = 'sales_agent' and
     not exists(select 1 from public.agents where id=p_agent_id and profile_id=auth.uid()) then
    raise exception 'forbidden' using errcode='42501';
  end if;

  insert into public.visits(id,agent_id,shop_id,visit_at,cash_paid,upi_paid,status)
  values (v_visit,p_agent_id,p_shop_id,coalesce(p_visit_at,now()),p_cash_paid,p_upi_paid,'pending');

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product := (v_item->>'product_id')::uuid;
    v_qty := coalesce((v_item->>'qty')::integer,0);
    v_free := coalesce((v_item->>'free_qty')::integer,0);
    if v_qty < 0 or v_free < 0 then raise exception 'quantities cannot be negative'; end if;
    if (select quantity from public.agent_stock where agent_id=p_agent_id and product_id=v_product) is null
       or (select quantity from public.agent_stock where agent_id=p_agent_id and product_id=v_product) < v_qty then
      raise exception 'insufficient agent stock';
    end if;
    update public.agent_stock set quantity=quantity-v_qty,updated_at=now()
    where agent_id=p_agent_id and product_id=v_product;
    insert into public.visit_items(visit_id,product_id,qty,free_qty)
    values (v_visit,v_product,v_qty,v_free);
    insert into public.stock_ledger(agent_id,product_id,quantity_delta,transaction_type,reference_id,created_by)
    values (p_agent_id,v_product,-v_qty,'visit',v_visit,auth.uid());
  end loop;
  return v_visit;
end;
$$;

create or replace function public.approve_visit(p_visit_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  if public.current_profile_role() not in ('head_office_admin','sales_manager') then raise exception 'forbidden' using errcode='42501'; end if;
  update public.visits set status='approved' where id=p_visit_id;
end; $$;

create or replace function public.reject_visit(p_visit_id uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  if public.current_profile_role() not in ('head_office_admin','sales_manager') then raise exception 'forbidden' using errcode='42501'; end if;
  update public.visits set status='rejected' where id=p_visit_id;
end; $$;

create or replace function public.record_payment(p_visit_id uuid, p_amount numeric, p_method text, p_reference text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid := gen_random_uuid();
begin
  if p_amount < 0 or p_method not in ('cash','upi') then raise exception 'invalid payment'; end if;
  insert into public.payments(id,visit_id,amount,method,reference,status,created_by)
  values(v_id,p_visit_id,p_amount,p_method,p_reference,'pending',auth.uid());
  return v_id;
end; $$;

create or replace function public.verify_upi(p_payment_id uuid, p_status text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if public.current_profile_role() not in ('head_office_admin','sales_manager') then raise exception 'forbidden' using errcode='42501'; end if;
  if p_status not in ('verified','rejected') then raise exception 'invalid status'; end if;
  update public.payments set status=p_status where id=p_payment_id and method='upi';
end; $$;

create or replace function public.settle_agent_day(p_agent_id uuid, p_settlement_day date, p_amount numeric)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
  if public.current_profile_role() not in ('head_office_admin','sales_manager') then raise exception 'forbidden' using errcode='42501'; end if;
  insert into public.agent_settlements(agent_id,settlement_day,amount,status,settled_by,settled_at)
  values(p_agent_id,p_settlement_day,p_amount,'settled',auth.uid(),now())
  on conflict (agent_id,settlement_day) do update set amount=excluded.amount,status='settled',settled_by=auth.uid(),settled_at=now()
  returning id into v_id;
  return v_id;
end; $$;

grant execute on function public.issue_stock(uuid,jsonb) to authenticated;
grant execute on function public.submit_visit(uuid,uuid,timestamptz,jsonb,numeric,numeric) to authenticated;
grant execute on function public.approve_visit(uuid) to authenticated;
grant execute on function public.reject_visit(uuid) to authenticated;
grant execute on function public.record_payment(uuid,numeric,text,text) to authenticated;
grant execute on function public.verify_upi(uuid,text) to authenticated;
grant execute on function public.settle_agent_day(uuid,date,numeric) to authenticated;

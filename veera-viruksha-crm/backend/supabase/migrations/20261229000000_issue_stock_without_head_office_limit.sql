begin;

drop function if exists public.issue_stock(uuid, jsonb);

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

revoke all on function public.issue_stock(uuid, jsonb) from public, anon;
grant execute on function public.issue_stock(uuid, jsonb) to authenticated;

commit;

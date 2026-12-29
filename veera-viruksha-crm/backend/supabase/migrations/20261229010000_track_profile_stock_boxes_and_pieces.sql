begin;

alter table public.profile_stock
  add column box_quantity integer not null default 0 check (box_quantity >= 0),
  add column piece_quantity integer not null default 0 check (piece_quantity >= 0);

update public.profile_stock stock
set box_quantity = stock.quantity / greatest(product.pcs_per_box, 1),
    piece_quantity = stock.quantity % greatest(product.pcs_per_box, 1)
from public.products product
where product.id = stock.product_id;

create or replace function public.issue_stock(p_profile_id uuid, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_item jsonb;
  v_product uuid;
  v_boxes integer;
  v_pieces integer;
  v_per_box integer;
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
    v_boxes := coalesce((v_item->>'boxes')::integer, 0);
    v_pieces := coalesce((v_item->>'pieces')::integer, 0);
    if v_product is null or v_boxes < 0 or v_pieces < 0 or (v_boxes = 0 and v_pieces = 0) then
      raise exception 'product and positive non-negative quantities are required';
    end if;

    select greatest(pcs_per_box, 1) into v_per_box
    from public.products
    where id = v_product;
    if not found then
      raise exception 'product not found';
    end if;

    v_qty := v_boxes * v_per_box + v_pieces;

    insert into public.profile_stock(profile_id, product_id, quantity, box_quantity, piece_quantity)
    values (p_profile_id, v_product, v_qty, v_boxes, v_pieces)
    on conflict (profile_id, product_id)
    do update set
      quantity = public.profile_stock.quantity + excluded.quantity,
      box_quantity = public.profile_stock.box_quantity + excluded.box_quantity,
      piece_quantity = public.profile_stock.piece_quantity + excluded.piece_quantity,
      updated_at = now();

    insert into public.stock_ledger(profile_id, product_id, quantity_delta, transaction_type, reference_id, created_by)
    values (p_profile_id, v_product, v_qty, 'issue', v_issue, auth.uid());
  end loop;

  return v_issue;
end;
$$;

create or replace function public.submit_visit(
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
  v_stock_quantity integer;
  v_stock_boxes integer;
  v_stock_pieces integer;
  v_per_box integer;
  v_qty_after_pieces integer;
  v_boxes_used integer;
  v_opened_box_pieces integer;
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

    select stock.quantity, stock.box_quantity, stock.piece_quantity, greatest(product.pcs_per_box, 1)
    into v_stock_quantity, v_stock_boxes, v_stock_pieces, v_per_box
    from public.profile_stock stock
    join public.products product on product.id = stock.product_id
    where stock.profile_id = p_profile_id
      and stock.product_id = v_product
    for update of stock;

    if not found or v_stock_quantity < v_qty then
      raise exception 'insufficient profile stock';
    end if;

    v_qty_after_pieces := greatest(v_qty - v_stock_pieces, 0);
    v_boxes_used := ceil(v_qty_after_pieces::numeric / v_per_box)::integer;
    v_opened_box_pieces := v_boxes_used * v_per_box - v_qty_after_pieces;

    update public.profile_stock
    set quantity = quantity - v_qty,
        box_quantity = box_quantity - v_boxes_used,
        piece_quantity = greatest(piece_quantity - v_qty, 0) + v_opened_box_pieces,
        updated_at = now()
    where profile_id = p_profile_id
      and product_id = v_product;

    insert into public.visit_items(visit_id, product_id, qty, free_qty)
    values (v_visit, v_product, v_qty, v_free);

    insert into public.stock_ledger(profile_id, product_id, quantity_delta, transaction_type, reference_id, created_by)
    values (p_profile_id, v_product, -v_qty, 'visit', v_visit, auth.uid());
  end loop;

  return v_visit;
end;
$$;

revoke all on function public.issue_stock(uuid, jsonb) from public, anon;
revoke all on function public.submit_visit(uuid, uuid, timestamptz, jsonb, numeric, numeric) from public, anon;
grant execute on function public.issue_stock(uuid, jsonb) to authenticated;
grant execute on function public.submit_visit(uuid, uuid, timestamptz, jsonb, numeric, numeric) to authenticated;

commit;

begin;

create function public.adjust_profile_stock(
  p_profile_id uuid,
  p_product_id uuid,
  p_boxes integer,
  p_pieces integer
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_per_box integer;
  v_old_quantity integer;
  v_old_boxes integer;
  v_old_pieces integer;
  v_new_quantity integer;
  v_adjustment uuid := gen_random_uuid();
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

  if p_boxes is null or p_pieces is null or p_boxes < 0 or p_pieces < 0 then
    raise exception 'box and piece quantities must be zero or greater';
  end if;

  select greatest(pcs_per_box, 1) into v_per_box
  from public.products
  where id = p_product_id;
  if not found then
    raise exception 'product not found';
  end if;

  v_new_quantity := p_boxes * v_per_box + p_pieces;

  insert into public.profile_stock(profile_id, product_id, quantity, box_quantity, piece_quantity)
  values (p_profile_id, p_product_id, 0, 0, 0)
  on conflict (profile_id, product_id) do nothing;

  select quantity, box_quantity, piece_quantity
  into v_old_quantity, v_old_boxes, v_old_pieces
  from public.profile_stock
  where profile_id = p_profile_id
    and product_id = p_product_id
  for update;

  if v_old_boxes = p_boxes and v_old_pieces = p_pieces then
    return;
  end if;

  update public.profile_stock
  set quantity = v_new_quantity,
      box_quantity = p_boxes,
      piece_quantity = p_pieces,
      updated_at = now()
  where profile_id = p_profile_id
    and product_id = p_product_id;

  insert into public.stock_ledger(profile_id, product_id, quantity_delta, transaction_type, reference_id, created_by, notes)
  values (
    p_profile_id,
    p_product_id,
    v_new_quantity - v_old_quantity,
    'adjustment',
    v_adjustment,
    auth.uid(),
    format('On-hand stock adjusted from %s box, %s pc to %s box, %s pc', v_old_boxes, v_old_pieces, p_boxes, p_pieces)
  );
end;
$$;

revoke all on function public.adjust_profile_stock(uuid, uuid, integer, integer) from public, anon;
grant execute on function public.adjust_profile_stock(uuid, uuid, integer, integer) to authenticated;

commit;

grant insert, update on table public.products to authenticated;

drop policy if exists "head office insert products" on public.products;
create policy "head office insert products"
on public.products for insert to authenticated
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office update products" on public.products;
create policy "head office update products"
on public.products for update to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
)
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

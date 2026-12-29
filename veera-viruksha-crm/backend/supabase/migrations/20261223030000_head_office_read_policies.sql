grant usage on schema public to authenticated;

grant select on table
  public.routes,
  public.agents,
  public.shops,
  public.products,
  public.inventory,
  public.agent_stock,
  public.settings
to authenticated;

drop policy if exists "head office read routes" on public.routes;
create policy "head office read routes"
on public.routes for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read agents" on public.agents;
create policy "head office read agents"
on public.agents for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read shops" on public.shops;
create policy "head office read shops"
on public.shops for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read products" on public.products;
create policy "head office read products"
on public.products for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read inventory" on public.inventory;
create policy "head office read inventory"
on public.inventory for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read agent stock" on public.agent_stock;
create policy "head office read agent stock"
on public.agent_stock for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office read settings" on public.settings;
create policy "head office read settings"
on public.settings for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

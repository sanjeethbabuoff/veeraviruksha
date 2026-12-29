grant usage on schema public to authenticated;

grant insert, update on table public.routes to authenticated;
grant insert, update on table public.agents to authenticated;

drop policy if exists "head office insert routes" on public.routes;
create policy "head office insert routes"
on public.routes for insert to authenticated
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office update routes" on public.routes;
create policy "head office update routes"
on public.routes for update to authenticated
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

drop policy if exists "head office insert agents" on public.agents;
create policy "head office insert agents"
on public.agents for insert to authenticated
with check (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office update agents" on public.agents;
create policy "head office update agents"
on public.agents for update to authenticated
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

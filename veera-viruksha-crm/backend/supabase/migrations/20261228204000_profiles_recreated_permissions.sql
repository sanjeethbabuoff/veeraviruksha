grant usage on schema public to authenticated, service_role;
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.profiles to service_role;

create or replace function public.is_head_office_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  );
$$;

grant execute on function public.is_head_office_user() to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_head_office_user());

drop policy if exists "head office update profiles" on public.profiles;
create policy "head office update profiles"
on public.profiles
for update
to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

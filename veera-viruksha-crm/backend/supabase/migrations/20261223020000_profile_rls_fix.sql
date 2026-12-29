grant usage on schema public to authenticated;
grant select on table public.profiles to authenticated;

alter table public.profiles enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
on public.profiles
for select
to authenticated
using (id = auth.uid());

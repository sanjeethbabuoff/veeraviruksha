create table if not exists public.line_assignments (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  route_id uuid not null references public.routes(id) on delete cascade,
  created_at timestamptz not null default now()
);

insert into public.line_assignments (profile_id, route_id)
select a.profile_id, a.route_id
from public.agents a
join public.profiles p on p.id = a.profile_id
where a.route_id is not null
  and p.role <> 'head_office_admin'
on conflict (profile_id) do update
set route_id = excluded.route_id;

alter table public.line_assignments enable row level security;

grant select, insert, update, delete on public.line_assignments to authenticated;

drop policy if exists "head office manage line assignments" on public.line_assignments;
create policy "head office manage line assignments"
on public.line_assignments for all to authenticated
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
  and not exists (
    select 1 from public.profiles assigned_profile
    where assigned_profile.id = line_assignments.profile_id
      and assigned_profile.role = 'head_office_admin'
  )
);

drop policy if exists "sales agents read own line assignment" on public.line_assignments;
create policy "sales agents read own line assignment"
on public.line_assignments for select to authenticated
using (
  profile_id = auth.uid()
  and exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role = 'sales_agent'
  )
);

create or replace function public.sync_agent_route_from_line_assignment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' then
    update public.agents
    set route_id = null
    where profile_id = old.profile_id;
    return old;
  end if;

  update public.agents
  set route_id = new.route_id
  where profile_id = new.profile_id;
  return new;
end;
$$;

drop trigger if exists line_assignment_sync_agent_route on public.line_assignments;
create trigger line_assignment_sync_agent_route
after insert or update of route_id or delete on public.line_assignments
for each row
execute function public.sync_agent_route_from_line_assignment();

create or replace function public.reject_head_office_line_assignment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if exists (
    select 1 from public.profiles
    where id = new.profile_id
      and role = 'head_office_admin'
  ) then
    raise exception 'Head Office admins cannot be assigned to lines';
  end if;
  return new;
end;
$$;

drop trigger if exists line_assignment_reject_head_office on public.line_assignments;
create trigger line_assignment_reject_head_office
before insert or update on public.line_assignments
for each row
execute function public.reject_head_office_line_assignment();

create or replace function public.clear_head_office_line_assignment()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.role = 'head_office_admin' and old.role is distinct from new.role then
    delete from public.line_assignments
    where profile_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists profile_clear_head_office_line_assignment on public.profiles;
create trigger profile_clear_head_office_line_assignment
after update of role on public.profiles
for each row
execute function public.clear_head_office_line_assignment();

delete from public.line_assignments assignment
using public.profiles profile
where profile.id = assignment.profile_id
  and profile.role = 'head_office_admin';

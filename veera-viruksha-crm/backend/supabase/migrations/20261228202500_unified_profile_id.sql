alter table public.profiles
  add column if not exists profile_code text,
  add column if not exists employee_code text;

drop index if exists public.profiles_profile_code_unique;

update public.profiles
set profile_code = upper(trim(profile_code))
where profile_code is not null;

update public.profiles
set profile_code = null
where profile_code is not null
  and trim(profile_code) = '';

update public.profiles
set profile_code = upper(trim(employee_code))
where profile_code is null
  and employee_code is not null
  and trim(employee_code) <> '';

do $$
begin
  if exists (
    select 1
    from public.agents
    where profile_id is null
  ) then
    raise exception 'Every agent must be linked to a profile before removing employee_code. Set agents.profile_id first.';
  end if;

  if exists (
    select upper(trim(profile_code))
    from public.profiles
    where profile_code is not null
    group by upper(trim(profile_code))
    having count(*) > 1
  ) then
    raise exception 'Duplicate Profile IDs exist. Resolve them before applying this migration.';
  end if;
end;
$$;

update public.profiles p
set profile_code = upper(trim(a.employee_code))
from public.agents a
where a.profile_id = p.id
  and p.profile_code is null;

do $$
begin
  if exists (
    select upper(trim(profile_code))
    from public.profiles
    where profile_code is not null
    group by upper(trim(profile_code))
    having count(*) > 1
  ) then
    raise exception 'Copying agent IDs created duplicate Profile IDs. Assign unique Profile IDs before applying this migration.';
  end if;
end;
$$;

create unique index if not exists profiles_profile_code_unique
  on public.profiles (upper(profile_code))
  where profile_code is not null;

drop index if exists public.profiles_employee_code_unique;
alter table public.profiles drop column if exists employee_code;
alter table public.agents alter column profile_id set not null;
alter table public.agents drop column if exists employee_code;

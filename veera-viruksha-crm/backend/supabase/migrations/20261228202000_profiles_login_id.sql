alter table public.profiles
  add column if not exists profile_code text;

update public.profiles
set profile_code = upper(trim(profile_code))
where profile_code is not null;

create unique index if not exists profiles_profile_code_unique
  on public.profiles (upper(profile_code))
  where profile_code is not null;

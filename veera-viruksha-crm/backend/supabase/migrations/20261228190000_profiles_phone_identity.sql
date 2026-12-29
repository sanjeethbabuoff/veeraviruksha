do $$
begin
  if exists (
    select 1
    from public.profiles
    where phone is null
       or phone !~ '^\+[1-9][0-9]{7,14}$'
  ) then
    raise exception 'Every profile must have a phone in E.164 format (for example +919876543210). Clean up profiles.phone before applying this migration.';
  end if;

  if exists (
    select phone
    from public.profiles
    group by phone
    having count(*) > 1
  ) then
    raise exception 'Duplicate profile phone numbers exist. Resolve them before applying this migration.';
  end if;
end;
$$;

alter table public.profiles
  alter column phone set not null;

create unique index if not exists profiles_phone_unique
  on public.profiles (phone);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_phone_e164_check'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_phone_e164_check
      check (phone ~ '^\+[1-9][0-9]{7,14}$');
  end if;
end;
$$;

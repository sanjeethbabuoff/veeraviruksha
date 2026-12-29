alter table public.profiles
  add column if not exists auth_email text;

update public.profiles as profile
set auth_email = auth_user.email
from auth.users as auth_user
where auth_user.id = profile.id
  and profile.auth_email is distinct from auth_user.email;

create unique index if not exists profiles_auth_email_unique
  on public.profiles (auth_email)
  where auth_email is not null;

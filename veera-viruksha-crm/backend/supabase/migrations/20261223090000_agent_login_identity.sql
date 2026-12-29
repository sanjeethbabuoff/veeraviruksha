alter table public.profiles
  add column if not exists employee_code text,
  add column if not exists auth_email text;

update public.profiles
set employee_code = upper(employee_code)
where employee_code is not null;

create unique index if not exists profiles_employee_code_unique
  on public.profiles (employee_code)
  where employee_code is not null;

create unique index if not exists profiles_auth_email_unique
  on public.profiles (auth_email)
  where auth_email is not null;

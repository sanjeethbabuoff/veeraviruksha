create extension if not exists pgcrypto;

create type public.app_role as enum ('head_office_admin', 'sales_manager', 'sales_agent');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text,
  role public.app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.routes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references public.profiles(id),
  route_id uuid references public.routes(id),
  employee_code text unique not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id),
  name text not null,
  phone text,
  address text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','inactive')),
  credit_limit numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  name text not null,
  unit text not null default 'piece',
  price numeric(14,2) not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.inventory (
  product_id uuid primary key references public.products(id),
  quantity integer not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.routes enable row level security;
alter table public.agents enable row level security;
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;

grant usage on schema public to authenticated;
grant select on table public.profiles to authenticated;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
on public.profiles
for select
to authenticated
using (id = auth.uid());

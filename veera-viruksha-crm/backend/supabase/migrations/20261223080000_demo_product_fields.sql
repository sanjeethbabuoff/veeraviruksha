alter table public.products
  add column if not exists unit_price numeric(14,2),
  add column if not exists pcs_per_box integer not null default 1,
  add column if not exists sort_order integer not null default 0;

update public.products
set unit_price = coalesce(unit_price, price)
where unit_price is null;

alter table public.products
  alter column unit_price set default 0,
  alter column unit_price set not null;

create table if not exists public.schemes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  buy_qty integer not null check (buy_qty > 0),
  free_qty integer not null default 0 check (free_qty >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.schemes enable row level security;
grant select, insert, update on table public.schemes to authenticated;

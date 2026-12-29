-- Run this only after the initial and API migrations are applied.
-- This file is intended to be rerunnable.

grant usage on schema public to authenticated;

-- Settings may not exist on older/partially applied databases.
create table if not exists public.settings (
  id integer primary key,
  default_credit_limit numeric(14,2) not null default 0,
  new_shop_credit_limit numeric(14,2) not null default 0,
  replacement_auto_qty integer not null default 0,
  ho_whatsapp text,
  app_url text,
  updated_at timestamptz not null default now()
);

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update on table public.routes to authenticated;
grant select, insert, update on table public.agents to authenticated;
grant select, insert, update on table public.shops to authenticated;
grant select, insert, update on table public.products to authenticated;
grant select, insert, update on table public.inventory to authenticated;
grant select on table public.agent_stock to authenticated;
grant select on table public.stock_ledger to authenticated;
grant select on table public.visits to authenticated;
grant select on table public.visit_items to authenticated;
grant select on table public.payments to authenticated;
grant select on table public.agent_settlements to authenticated;
grant select, insert, update on table public.settings to authenticated;

alter table public.profiles enable row level security;
alter table public.routes enable row level security;
alter table public.agents enable row level security;
alter table public.shops enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.agent_stock enable row level security;
alter table public.stock_ledger enable row level security;
alter table public.visits enable row level security;
alter table public.visit_items enable row level security;
alter table public.payments enable row level security;
alter table public.agent_settlements enable row level security;
alter table public.settings enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own"
on public.profiles for select to authenticated
using (id = auth.uid());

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

-- Read policies for Head Office modules.
drop policy if exists "head office read routes" on public.routes;
create policy "head office read routes"
on public.routes for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read agents" on public.agents;
create policy "head office read agents"
on public.agents for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read shops" on public.shops;
create policy "head office read shops"
on public.shops for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read products" on public.products;
create policy "head office read products"
on public.products for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read inventory" on public.inventory;
create policy "head office read inventory"
on public.inventory for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read agent stock" on public.agent_stock;
create policy "head office read agent stock"
on public.agent_stock for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read stock ledger" on public.stock_ledger;
create policy "head office read stock ledger"
on public.stock_ledger for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read visits" on public.visits;
create policy "head office read visits"
on public.visits for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read visit items" on public.visit_items;
create policy "head office read visit items"
on public.visit_items for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read payments" on public.payments;
create policy "head office read payments"
on public.payments for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read settlements" on public.agent_settlements;
create policy "head office read settlements"
on public.agent_settlements for select to authenticated
using (public.is_head_office_user());

drop policy if exists "head office read settings" on public.settings;
create policy "head office read settings"
on public.settings for select to authenticated
using (public.is_head_office_user());

-- Write policies for routes, agents, shops, and products.
drop policy if exists "head office insert routes" on public.routes;
create policy "head office insert routes"
on public.routes for insert to authenticated
with check (public.is_head_office_user());

drop policy if exists "head office update routes" on public.routes;
create policy "head office update routes"
on public.routes for update to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

drop policy if exists "head office insert agents" on public.agents;
create policy "head office insert agents"
on public.agents for insert to authenticated
with check (public.is_head_office_user());

drop policy if exists "head office update agents" on public.agents;
create policy "head office update agents"
on public.agents for update to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

drop policy if exists "head office insert shops" on public.shops;
create policy "head office insert shops"
on public.shops for insert to authenticated
with check (public.is_head_office_user());

drop policy if exists "head office update shops" on public.shops;
create policy "head office update shops"
on public.shops for update to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

drop policy if exists "head office insert products" on public.products;
create policy "head office insert products"
on public.products for insert to authenticated
with check (public.is_head_office_user());

drop policy if exists "head office update products" on public.products;
create policy "head office update products"
on public.products for update to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

drop policy if exists "head office write settings" on public.settings;
create policy "head office write settings"
on public.settings for all to authenticated
using (public.is_head_office_user())
with check (public.is_head_office_user());

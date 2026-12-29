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

alter table public.settings enable row level security;

grant select, insert, update on table public.settings to authenticated;

drop policy if exists "head office read settings" on public.settings;
create policy "head office read settings"
on public.settings for select to authenticated
using (
  exists (
    select 1 from public.profiles
    where id = auth.uid()
      and active
      and role in ('head_office_admin', 'sales_manager')
  )
);

drop policy if exists "head office write settings" on public.settings;
create policy "head office write settings"
on public.settings for all to authenticated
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
);

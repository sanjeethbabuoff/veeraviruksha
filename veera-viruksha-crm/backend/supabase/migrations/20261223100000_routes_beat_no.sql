alter table public.routes
  add column if not exists beat_no text;

create unique index if not exists routes_beat_no_unique
  on public.routes (beat_no)
  where beat_no is not null;

-- Keep Beat No. alphanumeric (letters/numbers; optional underscore/hyphen).
alter table public.routes drop constraint if exists routes_beat_no_alphanumeric;
alter table public.routes
  add constraint routes_beat_no_alphanumeric
  check (
    beat_no is null
    or beat_no ~ '^[A-Za-z0-9][A-Za-z0-9_-]*$'
  );

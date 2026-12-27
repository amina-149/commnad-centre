-- NICAT monthly update backlog. Additive; not applied anywhere.
create table if not exists nicat_updates (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  period text,
  progress text,
  metrics text,
  blockers text,
  next_steps text,
  state text not null default 'not_started' check (state in ('not_started','drafting','submitted')),
  submitted_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submitted_needs_record check (
    state <> 'submitted' or (coalesce(trim(period),'') <> '' and coalesce(trim(progress),'') <> '' and coalesce(trim(submitted_note),'') <> '')
  )
);
alter table nicat_updates enable row level security;
create trigger nicat_updates_touch before update on nicat_updates for each row execute function touch_updated_at();

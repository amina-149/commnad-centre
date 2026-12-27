-- Supports the Work Register, Top 3, Ideas and Sunday Review screens. Additive only: no drops, no data changes.
create table if not exists sunday_reviews (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  notes text,
  decisions text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table sunday_reviews enable row level security; -- founder-only via server-side service role, like weekly_priorities
alter table ideas add column if not exists updated_at timestamptz not null default now();
alter table weekly_priorities add column if not exists created_at timestamptz not null default now();
alter table weekly_priorities add column if not exists updated_at timestamptz not null default now();
alter table weekly_priorities alter column item_id drop not null;

create index if not exists work_items_deadline_idx on work_items (deadline) where status not in ('done','dropped','deferred');
create index if not exists work_items_company_status_idx on work_items (company_id, status);
create index if not exists ideas_state_idx on ideas (state, created_at desc);
create index if not exists audit_entity_idx on audit_events (entity, at desc);

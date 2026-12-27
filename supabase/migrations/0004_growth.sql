-- Opportunity pipeline and content drafts. Additive; not applied anywhere.
create table if not exists opportunities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  org text,
  kind text not null check (kind in ('client_lead','partnership','event','award','podcast','grant','speaking','publication')),
  market text,
  stage text not null default 'identified' check (stage in ('identified','researching','contacted','meeting','proposal','won','lost','parked')),
  source_url text check (source_url is null or source_url ~* '^https://'),
  value_note text,
  next_action text,
  next_action_date date,
  evidence_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint open_needs_next_action check (stage in ('won','lost','parked') or coalesce(trim(next_action),'') <> ''),
  constraint won_needs_evidence check (stage <> 'won' or coalesce(trim(evidence_note),'') <> '')
);
create table if not exists content_drafts (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('linkedin','instagram','youtube','blog','email')),
  title text not null,
  body text,
  state text not null default 'draft' check (state in ('draft','approved','posted')),
  planned_date date,
  post_url text check (post_url is null or post_url ~* '^https://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posted_needs_url check (state <> 'posted' or post_url is not null)
);
alter table opportunities enable row level security;
alter table content_drafts enable row level security;
create trigger opportunities_touch before update on opportunities for each row execute function touch_updated_at();
create trigger content_drafts_touch before update on content_drafts for each row execute function touch_updated_at();
create index if not exists opportunities_stage_idx on opportunities (stage, next_action_date);
create index if not exists content_state_idx on content_drafts (state, planned_date);

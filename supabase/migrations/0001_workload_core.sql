-- AMINA OS phase 0/1 core: companies, memberships, work register, ideas, audit.
create extension if not exists pgcrypto;

create table companies (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null default 'company' check (kind in ('company','personal','academic','funding'))
);

create table memberships (
  user_id uuid not null references auth.users(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  role text not null check (role in ('founder','manager','member','viewer')),
  primary key (user_id, company_id)
);

create or replace function is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from memberships m where m.user_id = auth.uid() and m.company_id = cid);
$$;

create table work_items (
  id uuid primary key default gen_random_uuid(),
  task_code text unique,
  title text not null,
  description text,
  company_id uuid not null references companies(id),
  project text,
  owner_id uuid references auth.users(id),
  owner_label text,
  deadline timestamptz,
  deadline_type text check (deadline_type in ('external','internal_target')),
  deadline_source_url text,
  next_action text,
  priority text not null default 'normal' check (priority in ('critical','high','normal','backlog')),
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','blocked','review','awaiting_external','done','dropped','deferred')),
  status_verified boolean not null default false,
  effort_hours numeric,
  source_ref text,
  completion_evidence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- an active task must have a next action
  constraint next_action_required check (
    status in ('done','dropped','deferred') or (next_action is not null and length(trim(next_action)) > 0)
  ),
  -- done requires evidence
  constraint done_needs_evidence check (
    status <> 'done' or (completion_evidence is not null and length(trim(completion_evidence)) > 0)
  )
);

create table work_item_dependencies (
  item_id uuid references work_items(id) on delete cascade,
  depends_on uuid references work_items(id) on delete cascade,
  primary key (item_id, depends_on)
);

create table weekly_priorities (
  id uuid primary key default gen_random_uuid(),
  week_start date not null,
  slot smallint not null check (slot between 1 and 3),
  item_id uuid references work_items(id),
  rationale text,
  unique (week_start, slot)
);

create table ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  company_id uuid references companies(id),
  potential_value text,
  effort_estimate text,
  resources_needed text,
  review_date date,
  state text not null default 'inbox' check (state in ('inbox','approved','scheduled','delegated','deferred','rejected')),
  created_at timestamptz not null default now()
);

create table inbox_items (
  id uuid primary key default gen_random_uuid(),
  source text not null,
  source_ref text,
  raw_text text not null,
  kind text not null default 'unclassified' check (kind in ('unclassified','instruction','idea','decision','commitment')),
  proposed_item jsonb,
  state text not null default 'pending' check (state in ('pending','accepted','rejected','duplicate')),
  created_at timestamptz not null default now()
);

create table audit_events (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  company_id uuid,
  entity text not null,
  entity_id text,
  action text not null,
  before jsonb,
  after jsonb,
  integration text,
  approval_id uuid,
  result text,
  error text
);

create or replace function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger work_items_touch before update on work_items for each row execute function touch_updated_at();

-- append-only audit
create or replace function audit_immutable() returns trigger language plpgsql as $$
begin raise exception 'audit_events is append-only'; end $$;
create trigger audit_no_update before update or delete on audit_events for each row execute function audit_immutable();

alter table companies enable row level security;
alter table memberships enable row level security;
alter table work_items enable row level security;
alter table work_item_dependencies enable row level security;
alter table weekly_priorities enable row level security;
alter table ideas enable row level security;
alter table inbox_items enable row level security;
alter table audit_events enable row level security;

create policy companies_read on companies for select using (is_member(id));
create policy memberships_self on memberships for select using (user_id = auth.uid());
create policy work_items_read on work_items for select using (is_member(company_id));
create policy work_items_write on work_items for all using (is_member(company_id)) with check (is_member(company_id));
create policy deps_read on work_item_dependencies for select using (
  exists (select 1 from work_items w where w.id = item_id and is_member(w.company_id)));
create policy ideas_all on ideas for all using (company_id is null or is_member(company_id))
  with check (company_id is null or is_member(company_id));
create policy audit_read on audit_events for select using (company_id is null or is_member(company_id));
-- weekly_priorities and inbox_items: founder-only; accessed through server-side service role until roles are modelled.

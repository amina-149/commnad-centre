-- Portfolio CMS with a verified-only publish gate enforced by the database. Additive; not applied anywhere.
create table if not exists portfolio_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('project','case_study','award','recognition','client','testimonial','metric')),
  title text not null,
  summary text,
  keywords text,
  evidence_url text check (evidence_url is null or evidence_url ~* '^https://'),
  evidence_note text,
  internal_note text, -- never public; e.g. where the claim came from
  verification text not null default 'user_stated' check (verification in ('user_stated','verified','rejected')),
  visibility text not null default 'draft' check (visibility in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint publish_needs_verified_proof check (
    visibility = 'draft' or (
      verification = 'verified'
      and (coalesce(trim(evidence_url), '') <> '' or coalesce(trim(evidence_note), '') <> '')
    )
  )
);
alter table portfolio_items enable row level security; -- accessed via server-side service role
create trigger portfolio_items_touch before update on portfolio_items for each row execute function touch_updated_at();
create index if not exists portfolio_public_idx on portfolio_items (visibility, kind);

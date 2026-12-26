# AMINA OS (command-center)

Founder Headquarters for Amina Riaz: one private app that controls workload, companies, portfolio, opportunities and growth.

Core rule: **One Founder, one Master Work Register, three weekly priorities, one Ideas Inbox, one Weekly Review.**

## Status
Foundation only. Nothing here is deployed. Build order is in `docs/ROADMAP.md`.

## Principles
- Server-side authorization on every action; the UI is not a security boundary.
- Company-scoped data enforced with Postgres row-level security.
- Read-only integrations first; no external action without founder approval.
- Nothing is marked done without completion evidence.
- Unverified claims stay "user_stated" until proof is attached.

## Layout
- `docs/` architecture and roadmap
- `supabase/migrations/` database schema (Postgres + RLS)
- `data/seed/` initial work register migrated from the founder's two-week overview (statuses unverified)

## Deploying (Vercel)
1. Import this repo in Vercel (Framework: Next.js, defaults).
2. Set the environment variable `APP_PASSWORD` (any strong password). Without it the app refuses all requests.
3. Deploy. The browser will ask for a login: any username, password = `APP_PASSWORD`.

The seed register contains private business information. Do not deploy without the password set.

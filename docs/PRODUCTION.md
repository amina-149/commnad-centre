# Production readiness (AMINA OS)

Status of the founder's checklist against what the app contains today (one gated page, a CSV seed, no database queries yet).

## Done in code
- Caching: seed parsed once per instance; responses are `private, no-store` so a CDN never caches private data; Next static assets stay immutable.
- Compression: gzip in Next; Brotli is applied automatically by Vercel's edge.
- Skeleton loader (`loading.tsx`), empty state, responsive layout, fade transition (respects reduced motion), no layout shift (skeleton heights match content).
- Security: constant-time password check, malformed-header crash fixed, failed-login rate limit (10 per 15 min per IP, per instance), security headers (CSP, HSTS, frame, nosniff), no `X-Powered-By`, `noindex`.
- Reliability: structured JSON logs, `/api/health` for uptime monitors, integration tests for the gate (`npm test`).

## Not applicable yet (no such feature exists)
Debounced search, lazy/WebP images (config ready for `next/image`), pagination (26 items), N+1 queries (no DB calls), optimistic UI / likes, Argon2id (no user passwords: one shared `APP_PASSWORD`), RBAC and SQL injection (no multi-user data layer yet), secure cookies (Basic auth sets none), idempotency keys (no payments), queues (no heavy jobs), API timeouts and circuit breakers (no outbound calls). Build these in with the Supabase/auth phase: Supabase Auth hashes passwords, RLS provides RBAC, and parameterised queries are the default.

## Needs infrastructure you set up
- Backups: Supabase Pro daily backups / PITR, once a database exists.
- Hard global rate limit: Vercel WAF rule or Upstash Redis (the in-app limiter is per instance).
- Load balancing, horizontal scaling, stateless servers: Vercel provides these; the app keeps no server state.
- Automatic rollback: Vercel keeps every deployment; use Instant Rollback, or promote a prior deployment.
- Tracing and P95 latency: enable Vercel Observability / Speed Insights (OpenTelemetry via `@vercel/otel` once there are real requests to trace). Point an uptime monitor at `/api/health`.

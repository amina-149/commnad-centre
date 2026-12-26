# Roadmap

Full architecture plan (Claude Doc): https://claude.ai/artifact/ArtaFLXVtWxM4sL7XvtmkU

| Phase | Scope |
|---|---|
| 0 | Auth with MFA, company and membership model, RLS, append-only audit log, policy engine skeleton, CI |
| 1 | Founder Workload Control (register, inbox, weekly top 3, ideas inbox, deadline engine, Sunday review); evidence-tagged claims and historical import; portfolio CMS with verified-only publish gate; Gmail and Calendar read adapters |
| 2 | Team and projects, OmniSolve and Kisan Pukar read-only adapters, GitHub read, global search |
| 3 | Change management and draft-then-send communications |
| 4 | Social and brand center via official APIs and exports |
| 5 | Growth reviews, 90-day planner, advisory mode, network module |
| 6 | Scheduled monitoring and opportunity alerts; write scopes enabled one at a time |

Suggested stack (pending founder approval): TypeScript, Next.js, Supabase (Postgres, RLS, storage), Vercel.

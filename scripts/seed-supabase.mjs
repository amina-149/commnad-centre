// One-off seed of the founder's 2026-12-26 register, stated claims and NICAT backlog into Supabase.
// DRY RUN by default. Writes only with --apply. Run by the owner, once, against the intended project:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-supabase.mjs --apply
// Refuses to run if work_items already has rows, so it cannot duplicate or overwrite data.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const apply = process.argv.includes("--apply");
if (!url || !key) { console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."); process.exit(1); }
const H = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
const rest = (p, init = {}) => fetch(`${url.replace(/\/$/, "")}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers ?? {}) } });

const [header, ...lines] = readFileSync(new URL("../data/seed/work_register_2026-12-26.csv", import.meta.url), "utf8").trim().split(/\r?\n/);
const cols = header.split(",");
const rows = lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cols[i], v])));
const PLACEHOLDER = "TO CONFIRM: founder to set next action";
const companies = [...new Set(rows.map((r) => r.company))].map((name) => ({ id: randomUUID(), name, kind: "company" }));
const cid = Object.fromEntries(companies.map((c) => [c.name, c.id]));
const items = rows.map((r, n) => ({
  task_code: `SEED-${String(n + 1).padStart(3, "0")}`, title: r.workstream, company_id: cid[r.company],
  deadline: r.deadline ? new Date(`${r.deadline}T23:59:59+05:00`).toISOString() : null,
  deadline_type: r.deadline ? "external" : null, priority: r.priority, status: r.status,
  status_verified: false, next_action: PLACEHOLDER, source_ref: r.source,
}));
// Mirrors src/lib/portfolio/seed.ts and src/lib/nicat/rules.ts (keep in sync).
const STATED = [
  ["award", "FAO AMR Project Competition 2025 winner", "fao,amr project", "Founder-stated; awaiting proof"],
  ["recognition", "NICAT Cohort 7", "nicat", "Founder-stated; incubated at NICAT. Do not imply formal government ties"],
  ["recognition", "See Pakistan 2026 Top 100", "see pakistan", "Founder-stated; awaiting proof"],
  ["recognition", "AeroFusion 2026 participant", "aerofusion", "Founder-stated; awaiting proof"],
  ["recognition", "Former Director, CTS Tech Summit 2", "cts tech summit", "Founder-stated; awaiting proof"],
  ["metric", "AI automation delivered for 50+ companies", "50+ companies,50 companies", "Founder-stated; needs a client list or invoices as proof"],
];
const portfolio = STATED.map(([kind, title, keywords, internal_note]) => ({ kind, title, keywords, internal_note, verification: "user_stated", visibility: "draft" }));
const nicat = [1, 2, 3, 4].map((n) => ({ label: `Missing monthly update ${n}`, state: "not_started" }));
console.log(`${portfolio.length} portfolio claims (unverified, unpublished), ${nicat.length} NICAT updates`);
console.log(`${companies.length} companies, ${items.length} work items${apply ? "" : " (dry run: pass --apply to write)"}`);
if (!apply) process.exit(0);

const existing = await rest("work_items?select=id&limit=1");
if (!existing.ok) { console.error("Cannot read work_items. Have migrations 0001-0005 been applied?"); process.exit(1); }
if ((await existing.json()).length) { console.error("work_items is not empty. Refusing to seed."); process.exit(1); }
for (const [t, body] of [["companies", companies], ["work_items", items], ["portfolio_items", portfolio], ["nicat_updates", nicat]]) {
  const r = await rest(t, { method: "POST", body: JSON.stringify(body) });
  if (!r.ok) { console.error(`${t} failed: ${r.status}`); process.exit(1); }
}
console.log("Seeded.");

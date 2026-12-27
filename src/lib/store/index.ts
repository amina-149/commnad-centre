import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createMemoryStore } from "./memory";
import { createSupabaseStore } from "./supabase";
import type { Row, Store } from "./types";
import { parseSeed } from "../seed";
import { nicatSeed } from "../nicat/rules";
import { portfolioSeed } from "../portfolio/seed";
import { dateToDeadlineIso, NEXT_ACTION_PLACEHOLDER } from "../workload/items";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** Seed rows in database shape. Shared by the in-memory store and scripts/seed-supabase.mjs's logic. */
export function seedRows(csv: string): { companies: Row[]; work_items: Row[] } {
  const items = parseSeed(csv);
  const names = [...new Set(items.map((i) => i.company))];
  const companies = names.map((name) => ({ id: `co-${slug(name)}`, name, kind: "company" }));
  const work_items = items.map((i) => ({
    id: i.id,
    task_code: i.id,
    title: i.title,
    company_id: `co-${slug(i.company)}`,
    deadline: i.deadline ? dateToDeadlineIso(i.deadline) : null,
    deadline_type: i.deadline ? "external" : null,
    priority: i.priority,
    status: i.status,
    status_verified: i.statusVerified,
    next_action: NEXT_ACTION_PLACEHOLDER,
    completion_evidence: null,
    source_ref: i.source,
    created_at: "2026-12-26T00:00:00.000Z",
    updated_at: "2026-12-26T00:00:00.000Z",
  }));
  return { companies, work_items };
}

declare global { var __aminaStore: Store | undefined; }

/** One store per server instance. Supabase when configured, otherwise a seeded in-memory demo store. */
export function getStore(): Store {
  if (globalThis.__aminaStore) return globalThis.__aminaStore;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let store: Store;
  if (url && key) {
    store = createSupabaseStore(url, key);
  } else {
    const csv = readFileSync(join(process.cwd(), "data/seed/work_register_2026-12-26.csv"), "utf8");
    store = createMemoryStore({ ...seedRows(csv), portfolio_items: portfolioSeed(), nicat_updates: nicatSeed() });
  }
  globalThis.__aminaStore = store;
  return store;
}

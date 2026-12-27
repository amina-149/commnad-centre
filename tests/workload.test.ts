import { describe, expect, it } from "vitest";
import { createMemoryStore } from "../src/lib/store/memory";
import { createSupabaseStore } from "../src/lib/store/supabase";
import { seedRows } from "../src/lib/store";
import { readFileSync } from "node:fs";
import { dateToDeadlineIso, deadlineIsoToDate, NEXT_ACTION_PLACEHOLDER, toWorkItem, validateItemInput } from "../src/lib/workload/items";
import { addDays, buildReview, weekStart } from "../src/lib/workload/review";

const csv = readFileSync("data/seed/work_register_2026-12-26.csv", "utf8");
const ok = { title: "t", company_id: "c", deadline: null, priority: "high", status: "in_progress", next_action: "call", completion_evidence: "", status_verified: false };

describe("validation", () => {
  it("requires next action while active, evidence for done", () => {
    expect(validateItemInput({ ...ok, next_action: "" })).toContain("Active items need a next action.");
    expect(validateItemInput({ ...ok, next_action: NEXT_ACTION_PLACEHOLDER })).toHaveLength(1);
    expect(validateItemInput({ ...ok, status: "done" }).join()).toMatch(/evidence/);
    expect(validateItemInput({ ...ok, status: "done", completion_evidence: "link" })).toEqual([]);
    expect(validateItemInput({ ...ok, status: "dropped", next_action: "" })).toEqual([]);
  });
  it("rejects bad enums and dates", () => {
    expect(validateItemInput({ ...ok, priority: "x", status: "y", deadline: "27/12" }).length).toBe(3);
  });
});

describe("dates", () => {
  it("round-trips founder calendar date", () => {
    expect(deadlineIsoToDate(dateToDeadlineIso("2026-12-31"))).toBe("2026-12-31");
  });
  it("week starts Monday in Karachi", () => {
    expect(weekStart(new Date("2026-12-27T17:30:00Z"))).toBe("2026-12-21"); // Sunday night Karachi
    expect(weekStart(new Date("2026-12-27T20:00:00Z"))).toBe("2026-12-28"); // already Monday 01:00 Karachi
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  });
});

describe("memory store + seed", () => {
  it("seeds all rows with placeholder next action read back as missing", async () => {
    const store = createMemoryStore(seedRows(csv));
    const { rows, total } = await store.list("work_items", { limit: 10, order: { column: "deadline" } });
    expect(total).toBe(26);
    expect(rows).toHaveLength(10);
    expect(rows[0].deadline).not.toBeNull();
    const cm = new Map((await store.list("companies")).rows.map((c) => [c.id, String(c.name)]));
    const item = toWorkItem(rows[0], cm);
    expect(item.nextAction).toBeNull();
    expect(item.statusVerified).toBe(false);
  });
  it("filters, searches, paginates, updates", async () => {
    const store = createMemoryStore(seedRows(csv));
    expect((await store.list("work_items", { eq: { priority: "critical" } })).total).toBe(5);
    expect((await store.list("work_items", { search: { columns: ["title"], q: "nicat" } })).total).toBeGreaterThan(1);
    const second = await store.list("work_items", { limit: 10, offset: 20 });
    expect(second.rows).toHaveLength(6);
    const r = await store.update("work_items", "SEED-001", { status: "in_progress" });
    expect(r.status).toBe("in_progress");
  });
});

describe("supabase adapter", () => {
  it("builds safe PostgREST queries and rejects unknown tables/columns", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response("[]", { status: 200, headers: { "content-range": "0-0/0" } });
    }) as unknown as typeof fetch;
    const s = createSupabaseStore("https://x.supabase.co", "k", f);
    await s.list("work_items", { eq: { status: "done" }, search: { columns: ["title"], q: "a,b)(*" }, limit: 5000 });
    expect(calls[0].url).toContain("status=eq.done");
    expect(decodeURIComponent(calls[0].url)).not.toMatch(/ilike\.\*a,b/);
    expect((calls[0].init.headers as Record<string, string>).Range).toBe("0-99");
    await expect(s.list("pg_user" as never)).rejects.toThrow();
    await expect(s.list("work_items", { eq: { "status;drop": "x" } })).rejects.toThrow();
  });
  it("does not leak response bodies in errors", async () => {
    const f = (async () => new Response("secret schema", { status: 500 })) as unknown as typeof fetch;
    await expect(createSupabaseStore("https://x", "k", f).insert("ideas", {})).rejects.not.toThrow(/secret/);
  });
});

describe("review", () => {
  it("counts only register facts", () => {
    const now = new Date("2026-12-27T17:30:00Z");
    const mk = (id: string, status: string, deadline: string | null) => ({
      id, company: "c", title: id, deadline, deadlineNote: "", priority: "high" as const, status: status as never,
      statusVerified: false, nextAction: null, completionEvidence: null, source: "",
    });
    const items = [mk("a", "done", null), mk("b", "in_progress", "2026-12-26"), mk("c", "in_progress", "2026-12-30")];
    const r = buildReview(items, [{ slot: 1, item_id: "a" }, { slot: 2, item_id: null }], new Set(["a"]), now);
    expect(r.prioritiesDone).toBe(1);
    expect(r.overdue.map((i) => i.id)).toEqual(["b"]);
    expect(r.nextSevenDays.map((i) => i.id)).toEqual(["c"]);
    expect(r.prompts.join(" ")).toMatch(/three priorities/);
  });
});

import { publishBlockers, unverifiedMentions, validatePortfolio } from "../src/lib/portfolio/rules";
import { portfolioSeed } from "../src/lib/portfolio/seed";

describe("portfolio publish gate", () => {
  const base = { kind: "award", title: "x", summary: "", evidence_url: "", evidence_note: "", keywords: "", verification: "user_stated", visibility: "draft" };
  it("blocks publishing unverified or unproven items", () => {
    expect(validatePortfolio({ ...base })).toEqual([]);
    expect(validatePortfolio({ ...base, visibility: "published" }).length).toBe(2);
    expect(publishBlockers({ verification: "verified", evidence_url: "", evidence_note: "" })).toHaveLength(1);
    expect(publishBlockers({ verification: "verified", evidence_url: "http://x", evidence_note: "" })[0]).toMatch(/https/);
    expect(validatePortfolio({ ...base, verification: "verified", evidence_url: "https://proof.example/a", visibility: "published" })).toEqual([]);
  });
  it("seeds every stated claim as unpublished and unverified", () => {
    const seed = portfolioSeed();
    expect(seed).toHaveLength(6);
    expect(seed.every((r) => r.verification === "user_stated" && r.visibility === "draft")).toBe(true);
    // a stated claim must not arrive pre-loaded with "proof"
    expect(seed.every((r) => !r.evidence_url && !r.evidence_note)).toBe(true);
  });
  it("flags copy that mentions unverified claims", () => {
    const seed = portfolioSeed();
    expect(unverifiedMentions("Proud FAO AMR project winner!", seed)).toEqual(["FAO AMR Project Competition 2025 winner"]);
    expect(unverifiedMentions("Enterprise AI agents for operations", seed)).toEqual([]);
  });
});

import { draftBlockers, validateOpportunity } from "../src/lib/growth/rules";

describe("growth rules", () => {
  const opp = { name: "n", org: "", kind: "client_lead", market: "UAE", stage: "contacted", source_url: "", value_note: "", next_action: "follow up", next_action_date: "", evidence_note: "" };
  it("opportunities: next action for open, evidence for won", () => {
    expect(validateOpportunity(opp)).toEqual([]);
    expect(validateOpportunity({ ...opp, next_action: "" })).toHaveLength(1);
    expect(validateOpportunity({ ...opp, stage: "won", next_action: "" })[0]).toMatch(/evidence/);
    expect(validateOpportunity({ ...opp, source_url: "http://x" })).toHaveLength(1);
  });
  it("drafts: unverified claims block approval, posted needs a link", () => {
    const d = { channel: "linkedin", title: "t", body: "We are NICAT Cohort 7 builders", state: "draft", planned_date: "", post_url: "" };
    const pf = portfolioSeed();
    expect(draftBlockers(d, pf)).toEqual([]);
    expect(draftBlockers({ ...d, state: "approved" }, pf)[0]).toMatch(/unverified/);
    expect(draftBlockers({ ...d, body: "Enterprise AI agents", state: "posted" }, pf)[0]).toMatch(/link/);
    const verified = pf.map((r) => ({ ...r, verification: "verified" }));
    expect(draftBlockers({ ...d, state: "approved" }, verified)).toEqual([]);
  });
});

import { nicatSeed, validateNicat } from "../src/lib/nicat/rules";
describe("nicat", () => {
  it("seeds four blank updates and requires a send record to submit", () => {
    const s = nicatSeed();
    expect(s).toHaveLength(4);
    expect(s.every((r) => r.period === null && r.progress === null)).toBe(true);
    const base = { period: "", progress: "", metrics: "", blockers: "", next_steps: "", state: "drafting", submitted_note: "" };
    expect(validateNicat(base)).toEqual([]);
    expect(validateNicat({ ...base, state: "submitted" })).toHaveLength(3);
  });
});

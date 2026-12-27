"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/store";
import { audit } from "@/lib/workload/data";
import { dateToDeadlineIso, NEXT_ACTION_PLACEHOLDER, validateItemInput, type ItemInput } from "@/lib/workload/items";
import { draftBlockers, validateOpportunity } from "@/lib/growth/rules";
import { validateNicat } from "@/lib/nicat/rules";
import { weekStart } from "@/lib/workload/review";
import { validatePortfolio, type PortfolioInput } from "@/lib/portfolio/rules";


const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (path: string, error?: string) =>
  redirect(error ? `${path}${path.includes("?") ? "&" : "?"}error=${encodeURIComponent(error)}` : path);

function readItem(f: FormData): ItemInput {
  return {
    title: s(f, "title"), company_id: s(f, "company_id"), deadline: s(f, "deadline") || null,
    priority: s(f, "priority"), status: s(f, "status"), next_action: s(f, "next_action"),
    completion_evidence: s(f, "completion_evidence"), status_verified: f.get("status_verified") === "on",
  };
}

export async function saveWorkItem(f: FormData) {
  const id = s(f, "id");
  const input = readItem(f);
  const errors = validateItemInput(input);
  const path = id ? `/register/${id}` : "/register/new";
  if (errors.length) back(path, errors.join(" "));
  const row = {
    title: input.title, company_id: input.company_id,
    deadline: input.deadline ? dateToDeadlineIso(input.deadline) : null,
    deadline_type: input.deadline ? "external" : null,
    priority: input.priority, status: input.status,
    next_action: input.next_action || NEXT_ACTION_PLACEHOLDER,
    completion_evidence: input.completion_evidence || null,
    // Only the founder's explicit tick marks a status as verified.
    status_verified: input.status_verified,
  };
  const store = getStore();
  if (id) {
    const before = await store.get("work_items", id);
    const after = await store.update("work_items", id, row);
    await audit("work_item", id, "update", before, after);
  } else {
    const created = await store.insert("work_items", { ...row, source_ref: "entered in AMINA OS" });
    await audit("work_item", created.id, "create", null, created);
  }
  revalidatePath("/register"); revalidatePath("/deadlines"); revalidatePath("/top3");
  back("/register");
}

export async function setWeeklyPriorities(f: FormData) {
  const ids = [1, 2, 3].map((n) => s(f, `slot${n}`));
  const chosen = ids.filter(Boolean);
  if (new Set(chosen).size !== chosen.length) back("/top3", "The same item cannot fill two slots.");
  const ws = weekStart(new Date());
  const store = getStore();
  const existing = (await store.list("weekly_priorities", { eq: { week_start: ws } })).rows;
  for (let n = 1; n <= 3; n++) {
    const item_id = ids[n - 1] || null;
    const row = existing.find((r) => r.slot === n);
    if (row) await store.update("weekly_priorities", row.id, { item_id });
    else await store.insert("weekly_priorities", { week_start: ws, slot: n, item_id });
  }
  await audit("weekly_priorities", ws, "set", existing, ids);
  revalidatePath("/top3"); revalidatePath("/review");
  back("/top3");
}

const IDEA_STATES = ["inbox", "approved", "scheduled", "delegated", "deferred", "rejected"];

export async function addIdea(f: FormData) {
  const title = s(f, "title");
  if (!title || title.length > 300) back("/ideas", "Give the idea a title (max 300 characters).");
  const created = await getStore().insert("ideas", {
    title, description: s(f, "description") || null, company_id: s(f, "company_id") || null,
    potential_value: s(f, "potential_value") || null, effort_estimate: s(f, "effort_estimate") || null,
    review_date: s(f, "review_date") || null, state: "inbox",
  });
  await audit("idea", created.id, "create", null, created);
  revalidatePath("/ideas");
  back("/ideas");
}

export async function setIdeaState(f: FormData) {
  const id = s(f, "id"), state = s(f, "state");
  if (!IDEA_STATES.includes(state)) back("/ideas", "Invalid state.");
  const store = getStore();
  const before = await store.get("ideas", id);
  const after = await store.update("ideas", id, { state });
  await audit("idea", id, `state:${state}`, before, after);
  revalidatePath("/ideas");
  back("/ideas");
}

export async function saveReview(f: FormData) {
  const ws = weekStart(new Date());
  const notes = s(f, "notes").slice(0, 5000);
  const decisions = s(f, "decisions").slice(0, 5000);
  const store = getStore();
  const existing = (await store.list("sunday_reviews", { eq: { week_start: ws } })).rows[0];
  const row = existing
    ? await store.update("sunday_reviews", existing.id, { notes, decisions })
    : await store.insert("sunday_reviews", { week_start: ws, notes, decisions });
  await audit("sunday_review", row.id, existing ? "update" : "create", existing ?? null, row);
  revalidatePath("/review");
  back("/review");
}

// ---- Portfolio CMS -------------------------------------------------------

export async function savePortfolioItem(f: FormData) {
  const id = s(f, "id");
  const input: PortfolioInput = {
    kind: s(f, "kind"), title: s(f, "title"), summary: s(f, "summary").slice(0, 2000),
    evidence_url: s(f, "evidence_url"), evidence_note: s(f, "evidence_note").slice(0, 1000),
    keywords: s(f, "keywords").slice(0, 300), verification: s(f, "verification"), visibility: s(f, "visibility"),
  };
  const path = id ? `/portfolio/${id}` : "/portfolio/new";
  const errors = validatePortfolio(input);
  if (errors.length) back(path, errors.join(" "));
  const store = getStore();
  const before = id ? await store.get("portfolio_items", id) : null;
  const wasPublished = before?.visibility === "published";
  const row = {
    ...input, internal_note: s(f, "internal_note").slice(0, 1000) || null, evidence_url: input.evidence_url || null, evidence_note: input.evidence_note || null,
    published_at: input.visibility === "published" ? (wasPublished ? before!.published_at : new Date().toISOString()) : null,
  };
  const saved = id ? await store.update("portfolio_items", id, row) : await store.insert("portfolio_items", row);
  await audit("portfolio_item", saved.id, id ? "update" : "create", before, saved);
  revalidatePath("/portfolio");
  back("/portfolio");
}

/** Pulls a published item back to draft (e.g. if proof turns out to be wrong). Always allowed. */
export async function unpublishPortfolioItem(f: FormData) {
  const id = s(f, "id");
  const store = getStore();
  const before = await store.get("portfolio_items", id);
  const after = await store.update("portfolio_items", id, { visibility: "draft", published_at: null });
  await audit("portfolio_item", id, "unpublish", before, after);
  revalidatePath("/portfolio");
  back("/portfolio");
}

// ---- Growth: opportunities and content drafts ------------------------------
export async function saveOpportunity(f: FormData) {
  const id = s(f, "id");
  const input = {
    name: s(f, "name"), org: s(f, "org"), kind: s(f, "kind"), market: s(f, "market"), stage: s(f, "stage"),
    source_url: s(f, "source_url"), value_note: s(f, "value_note").slice(0, 500), next_action: s(f, "next_action"),
    next_action_date: s(f, "next_action_date"), evidence_note: s(f, "evidence_note").slice(0, 1000),
  };
  const path = id ? `/opportunities/${id}` : "/opportunities/new";
  const errors = validateOpportunity(input);
  if (errors.length) back(path, errors.join(" "));
  const row = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v || null]));
  const store = getStore();
  const before = id ? await store.get("opportunities", id) : null;
  const saved = id ? await store.update("opportunities", id, row) : await store.insert("opportunities", row);
  await audit("opportunity", saved.id, id ? "update" : "create", before, saved);
  revalidatePath("/opportunities");
  back("/opportunities");
}

export async function saveDraft(f: FormData) {
  const id = s(f, "id");
  const input = {
    channel: s(f, "channel"), title: s(f, "title"), body: s(f, "body").slice(0, 10000), state: s(f, "state"),
    planned_date: s(f, "planned_date"), post_url: s(f, "post_url"),
  };
  const path = id ? `/content/${id}` : "/content/new";
  const store = getStore();
  const portfolio = (await store.list("portfolio_items", { limit: 100 })).rows;
  const errors = draftBlockers(input, portfolio);
  if (errors.length) back(path, errors.join(" "));
  const row = Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v || null]));
  const before = id ? await store.get("content_drafts", id) : null;
  const saved = id ? await store.update("content_drafts", id, row) : await store.insert("content_drafts", row);
  await audit("content_draft", saved.id, id ? "update" : "create", before, saved);
  revalidatePath("/content");
  back("/content");
}

// ---- NICAT monthly updates -------------------------------------------------
export async function saveNicat(f: FormData) {
  const id = s(f, "id");
  const input = {
    period: s(f, "period"), progress: s(f, "progress").slice(0, 5000), metrics: s(f, "metrics").slice(0, 2000),
    blockers: s(f, "blockers").slice(0, 2000), next_steps: s(f, "next_steps").slice(0, 2000),
    state: s(f, "state"), submitted_note: s(f, "submitted_note").slice(0, 500),
  };
  const errors = validateNicat(input);
  if (errors.length) back(`/nicat/${id}`, errors.join(" "));
  const store = getStore();
  const before = await store.get("nicat_updates", id);
  if (!before) back("/nicat", "Update not found.");
  const after = await store.update("nicat_updates", id, Object.fromEntries(Object.entries(input).map(([k, v]) => [k, v || null])));
  await audit("nicat_update", id, "update", before, after);
  revalidatePath("/nicat"); revalidatePath("/command");
  back("/nicat");
}

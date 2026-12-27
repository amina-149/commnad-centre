"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getStore } from "@/lib/store";
import { audit } from "@/lib/workload/data";
import { dateToDeadlineIso, NEXT_ACTION_PLACEHOLDER, validateItemInput, type ItemInput } from "@/lib/workload/items";
import { weekStart } from "@/lib/workload/review";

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

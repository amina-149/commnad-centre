import type { WorkItem } from "../types";
import { bucketFor, deadlineInstant, missingNextAction, needsVerification } from "../deadlines";
import { alwaysVisible } from "../priorities";

/** Monday (Karachi calendar) of the week containing `now`, as YYYY-MM-DD. */
export function weekStart(now: Date): string {
  const k = new Date(now.getTime() + 5 * 3600_000); // shift so UTC getters read Karachi wall time
  const dow = (k.getUTCDay() + 6) % 7; // Monday = 0
  k.setUTCDate(k.getUTCDate() - dow);
  return k.toISOString().slice(0, 10);
}
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export interface WeeklyReview {
  weekStart: string;
  priorities: { slot: number; item: WorkItem | null; done: boolean }[];
  prioritiesDone: number;
  overdue: WorkItem[];
  nextSevenDays: WorkItem[];
  needsVerification: number;
  missingNextAction: number;
  closedThisWeek: WorkItem[];
  prompts: string[];
}

/** Facts for the Sunday review. Pure: no I/O, no invented progress; only what the register says. */
export function buildReview(
  items: WorkItem[], slots: { slot: number; item_id: string | null }[], closedIds: Set<string>, now: Date,
): WeeklyReview {
  const byId = new Map(items.map((i) => [i.id, i]));
  const priorities = [1, 2, 3].map((slot) => {
    const id = slots.find((s) => s.slot === slot)?.item_id ?? null;
    const item = id ? byId.get(id) ?? null : null;
    return { slot, item, done: item?.status === "done" };
  });
  const overdue = items.filter((i) => !["done", "dropped", "deferred"].includes(i.status) && bucketFor(i, now) === "overdue");
  const nextSevenDays = alwaysVisible(items, now).filter((i) => bucketFor(i, now) !== "overdue")
    .sort((a, b) => deadlineInstant(a.deadline!).getTime() - deadlineInstant(b.deadline!).getTime());
  const prompts: string[] = [];
  if (priorities.some((p) => !p.item)) prompts.push("Choose all three priorities for next week.");
  if (overdue.length) prompts.push(`${overdue.length} overdue item(s): finish, renegotiate, or drop each one explicitly.`);
  if (needsVerification(items).length) prompts.push("Confirm the real status of unverified items.");
  if (missingNextAction(items).length) prompts.push("Give every active item a next action.");
  return {
    weekStart: weekStart(now), priorities, prioritiesDone: priorities.filter((p) => p.done).length,
    overdue, nextSevenDays,
    needsVerification: needsVerification(items).length,
    missingNextAction: missingNextAction(items).length,
    closedThisWeek: items.filter((i) => closedIds.has(i.id)),
    prompts,
  };
}

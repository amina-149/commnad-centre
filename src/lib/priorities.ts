import type { WorkItem } from "./types";
import { bucketFor } from "./deadlines";

export const MAX_WEEKLY_PRIORITIES = 3;

export function validateWeeklyPriorities(chosen: WorkItem[]): string[] {
  const errors: string[] = [];
  if (chosen.length > MAX_WEEKLY_PRIORITIES) {
    errors.push(`Only ${MAX_WEEKLY_PRIORITIES} strategic priorities are allowed per week; got ${chosen.length}.`);
  }
  if (new Set(chosen.map((c) => c.id)).size !== chosen.length) errors.push("Duplicate priority item.");
  return errors;
}

/**
 * Fixed external deadlines within 7 days stay visible regardless of the three strategic priorities.
 * They are never hidden to enforce the limit.
 */
export function alwaysVisible(items: WorkItem[], now: Date): WorkItem[] {
  return items.filter((i) => {
    if (["done", "dropped", "deferred"].includes(i.status)) return false;
    const b = bucketFor(i, now);
    return b === "overdue" || b === "within_24h" || b === "within_72h" || b === "within_7d";
  });
}

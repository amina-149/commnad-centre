import type { WorkItem } from "./types";

export const FOUNDER_TZ = "Asia/Karachi"; // UTC+05:00, no DST
const TZ_OFFSET = "+05:00";

export type Bucket = "overdue" | "within_24h" | "within_72h" | "within_7d" | "later" | "no_date";

const CLOSED = new Set(["done", "dropped", "deferred"]);

/** A date-only deadline is treated as end of that day in the founder's time zone. */
export function deadlineInstant(date: string): Date {
  return new Date(`${date}T23:59:59${TZ_OFFSET}`);
}

export function bucketFor(item: WorkItem, now: Date): Bucket {
  if (!item.deadline) return "no_date";
  const hours = (deadlineInstant(item.deadline).getTime() - now.getTime()) / 36e5;
  if (hours < 0) return "overdue";
  if (hours <= 24) return "within_24h";
  if (hours <= 72) return "within_72h";
  if (hours <= 24 * 7) return "within_7d";
  return "later";
}

export function deadlineReport(items: WorkItem[], now: Date) {
  const open = items.filter((i) => !CLOSED.has(i.status));
  const groups: Record<Bucket, WorkItem[]> = {
    overdue: [], within_24h: [], within_72h: [], within_7d: [], later: [], no_date: [],
  };
  for (const i of open) groups[bucketFor(i, now)].push(i);
  for (const k of Object.keys(groups) as Bucket[]) {
    groups[k].sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"));
  }
  return groups;
}

/** Items that cannot be trusted yet: status never confirmed by the founder, or an active item without a next action. */
export function needsVerification(items: WorkItem[]) {
  return items.filter((i) => !CLOSED.has(i.status) && !i.statusVerified);
}
export function missingNextAction(items: WorkItem[]) {
  return items.filter((i) => !CLOSED.has(i.status) && !i.nextAction?.trim());
}

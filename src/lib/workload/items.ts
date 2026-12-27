import type { Priority, Status, WorkItem } from "../types";
import type { Row } from "../store/types";

export const PRIORITIES: Priority[] = ["critical", "high", "normal", "backlog"];
export const STATUSES: Status[] = [
  "not_started", "in_progress", "blocked", "review", "awaiting_external", "done", "dropped", "deferred",
];
export const CLOSED: Status[] = ["done", "dropped", "deferred"];

/**
 * Stored in next_action for imported rows where the founder never supplied one, so the database rule
 * "active task needs a next action" holds without inventing content. Read back as "missing".
 */
export const NEXT_ACTION_PLACEHOLDER = "TO CONFIRM: founder to set next action";

const KARACHI_OFFSET_MS = 5 * 3600_000;

/** YYYY-MM-DD (founder's calendar date) -> end of that day in Asia/Karachi, as an ISO instant. */
export function dateToDeadlineIso(date: string): string {
  return new Date(`${date}T23:59:59+05:00`).toISOString();
}
export function deadlineIsoToDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : new Date(t + KARACHI_OFFSET_MS).toISOString().slice(0, 10);
}

export function toWorkItem(row: Row, companies: Map<string, string>): WorkItem {
  const na = typeof row.next_action === "string" ? row.next_action.trim() : "";
  return {
    id: row.id,
    company: companies.get(String(row.company_id)) ?? "Unknown",
    title: String(row.title),
    deadline: deadlineIsoToDate(row.deadline as string | null),
    deadlineNote: String(row.deadline_type ?? ""),
    priority: row.priority as Priority,
    status: row.status as Status,
    statusVerified: row.status_verified === true,
    nextAction: na && na !== NEXT_ACTION_PLACEHOLDER ? na : null,
    completionEvidence: (row.completion_evidence as string | null) ?? null,
    source: String(row.source_ref ?? ""),
  };
}

export interface ItemInput {
  title: string; company_id: string; deadline: string | null; priority: string; status: string;
  next_action: string; completion_evidence: string; status_verified: boolean;
}

/** Same rules as the database constraints, so users get a message instead of a 400. */
export function validateItemInput(i: ItemInput, now = new Date()): string[] {
  const e: string[] = [];
  if (!i.title.trim()) e.push("Title is required.");
  if (i.title.length > 300) e.push("Title is too long (max 300).");
  if (!i.company_id) e.push("Company is required.");
  if (!PRIORITIES.includes(i.priority as Priority)) e.push("Invalid priority.");
  if (!STATUSES.includes(i.status as Status)) e.push("Invalid status.");
  if (i.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(i.deadline)) e.push("Deadline must be a date (YYYY-MM-DD).");
  const closed = CLOSED.includes(i.status as Status);
  if (!closed && (!i.next_action.trim() || i.next_action.trim() === NEXT_ACTION_PLACEHOLDER)) {
    e.push("Active items need a next action.");
  }
  if (i.status === "done" && !i.completion_evidence.trim()) {
    e.push("Done needs completion evidence (link, file name or a sentence on what proves it).");
  }
  void now;
  return e;
}

export const isClosed = (s: string) => (CLOSED as string[]).includes(s);

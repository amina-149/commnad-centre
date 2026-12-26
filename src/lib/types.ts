export type Priority = "critical" | "high" | "normal" | "backlog";
export type Status =
  | "not_started" | "in_progress" | "blocked" | "review"
  | "awaiting_external" | "done" | "dropped" | "deferred";

export interface WorkItem {
  id: string;
  company: string;
  title: string;
  /** ISO date (YYYY-MM-DD) or null when the founder gave no date. Never invented. */
  deadline: string | null;
  deadlineNote: string;
  priority: Priority;
  status: Status;
  statusVerified: boolean;
  nextAction: string | null;
  completionEvidence: string | null;
  source: string;
}

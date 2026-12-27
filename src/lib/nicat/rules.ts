import type { Row } from "../store/types";

export const NICAT_STATES = ["not_started", "drafting", "submitted"] as const;

export interface NicatInput { period: string; progress: string; metrics: string; blockers: string; next_steps: string; state: string; submitted_note: string }

export function validateNicat(i: NicatInput): string[] {
  const e: string[] = [];
  if (!(NICAT_STATES as readonly string[]).includes(i.state)) e.push("Invalid state.");
  if (i.state === "submitted") {
    if (!i.period.trim()) e.push("Say which month this update covers.");
    if (!i.progress.trim()) e.push("Progress is empty.");
    if (!i.submitted_note.trim()) e.push("Record how/when it was sent (e.g. email date or portal receipt).");
  }
  return e;
}

/**
 * The founder said four monthly updates are missing but did not say which months, so the backlog is four
 * unlabelled rows to be assigned a month by her. No content is pre-written.
 */
export function nicatSeed(): Row[] {
  return [1, 2, 3, 4].map((n) => ({
    id: `NICAT-${n}`, label: `Missing monthly update ${n}`, period: null, progress: null, metrics: null,
    blockers: null, next_steps: null, state: "not_started", submitted_note: null,
    created_at: "2026-12-27T00:00:00.000Z", updated_at: "2026-12-27T00:00:00.000Z",
  }));
}

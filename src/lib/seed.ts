import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Priority, Status, WorkItem } from "./types";

/** Minimal CSV parser for the seed file (no quoted commas are used in it). */
export function parseSeed(csv: string): WorkItem[] {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  const cols = header.split(",");
  return rows.map((line, n) => {
    const v = line.split(",");
    const r = Object.fromEntries(cols.map((c, i) => [c, v[i] ?? ""]));
    return {
      id: `SEED-${String(n + 1).padStart(3, "0")}`,
      company: r.company,
      title: r.workstream,
      deadline: r.deadline || null,
      deadlineNote: r.deadline_note,
      priority: r.priority as Priority,
      status: r.status as Status,
      statusVerified: r.status_verified === "true",
      nextAction: null, // not supplied; must be set by the founder
      completionEvidence: null,
      source: r.source,
    };
  });
}

let cached: WorkItem[] | undefined;

/** The CSV never changes at runtime, so parse it once per server instance instead of on every request. */
export function loadSeed(): WorkItem[] {
  if (cached) return cached;
  const file = join(process.cwd(), "data/seed/work_register_2026-12-26.csv");
  cached = parseSeed(readFileSync(file, "utf8"));
  return cached;
}

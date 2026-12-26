import { describe, expect, it } from "vitest";
import { bucketFor, deadlineReport, missingNextAction } from "../src/lib/deadlines";
import { alwaysVisible, validateWeeklyPriorities } from "../src/lib/priorities";
import { parseSeed } from "../src/lib/seed";
import { readFileSync } from "node:fs";
import type { WorkItem } from "../src/lib/types";

const base: WorkItem = {
  id: "x", company: "c", title: "t", deadline: null, deadlineNote: "", priority: "high",
  status: "not_started", statusVerified: false, nextAction: "do it", completionEvidence: null, source: "s",
};
const now = new Date("2026-12-26T15:00:00Z"); // 20:00 Karachi

describe("deadline buckets (Asia/Karachi)", () => {
  it("27 Dec is within 72h, end of day Karachi", () => {
    expect(bucketFor({ ...base, deadline: "2026-12-27" }, now)).toBe("within_72h");
  });
  it("today's date is within 24h, yesterday is overdue", () => {
    expect(bucketFor({ ...base, deadline: "2026-12-26" }, now)).toBe("within_24h");
    expect(bucketFor({ ...base, deadline: "2026-12-25" }, now)).toBe("overdue");
  });
  it("no date stays no_date (never invented)", () => {
    expect(bucketFor(base, now)).toBe("no_date");
  });
  it("closed items are excluded", () => {
    const r = deadlineReport([{ ...base, deadline: "2026-12-25", status: "done" }], now);
    expect(r.overdue).toHaveLength(0);
  });
});

describe("priorities", () => {
  it("rejects more than three", () => {
    const four = [1, 2, 3, 4].map((n) => ({ ...base, id: String(n) }));
    expect(validateWeeklyPriorities(four)).toHaveLength(1);
    expect(validateWeeklyPriorities(four.slice(0, 3))).toHaveLength(0);
  });
  it("hard deadlines stay visible outside the top three", () => {
    const items = [{ ...base, id: "a", deadline: "2026-12-28" }, { ...base, id: "b" }];
    expect(alwaysVisible(items, now).map((i) => i.id)).toEqual(["a"]);
  });
});

describe("seed", () => {
  const items = parseSeed(readFileSync("data/seed/work_register_2026-12-26.csv", "utf8"));
  it("loads 26 unverified items without invented next actions", () => {
    expect(items).toHaveLength(26);
    expect(items.every((i) => !i.statusVerified)).toBe(true);
    expect(missingNextAction(items).length).toBeGreaterThan(0);
  });
  it("keeps only the dates the founder gave", () => {
    const dated = items.filter((i) => i.deadline).map((i) => i.deadline).sort();
    expect(dated).toEqual(["2026-12-27", "2026-12-28", "2026-12-28", "2026-12-30", "2026-12-31", "2027-01-15", "2027-01-30"]);
  });
});

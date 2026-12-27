import { loadSeed } from "@/lib/seed";
import { deadlineReport, missingNextAction, needsVerification, FOUNDER_TZ } from "@/lib/deadlines";
import type { Bucket } from "@/lib/deadlines";

export const dynamic = "force-dynamic";

const LABELS: Record<Bucket, string> = {
  overdue: "Overdue",
  within_24h: "Due within 24 hours",
  within_72h: "Due within 72 hours",
  within_7d: "Due within 7 days",
  later: "Later",
  no_date: "No date given",
};

export default function Home() {
  const items = loadSeed();
  const now = new Date();
  const groups = deadlineReport(items, now);
  return (
    <main>
      <h1>AMINA OS: Work Register</h1>
      <p>
        {items.length} items from the founder's 2026-12-26 overview. All statuses are unverified until confirmed
        ({needsVerification(items).length} to verify, {missingNextAction(items).length} without a next action).
        Times in {FOUNDER_TZ}.
      </p>
      {items.length === 0 && (
        <p className="empty">No work items yet. Add your first item to the Master Work Register to see deadlines here.</p>
      )}
      {(Object.keys(LABELS) as Bucket[]).map((b) =>
        groups[b].length === 0 ? null : (
          <section key={b}>
            <h2>{LABELS[b]} ({groups[b].length})</h2>
            <ul>
              {groups[b].map((i) => (
                <li key={i.id}>
                  <strong>{i.title}</strong> — {i.company}
                  {i.deadline ? `, ${i.deadline}` : ""} [{i.priority}, {i.status}
                  {i.statusVerified ? "" : ", unverified"}]
                </li>
              ))}
            </ul>
          </section>
        ),
      )}
    </main>
  );
}

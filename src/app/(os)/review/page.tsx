import Link from "next/link";
import { getStore } from "@/lib/store";
import { loadAllItems } from "@/lib/workload/data";
import { buildReview, weekStart } from "@/lib/workload/review";
import { saveReview } from "../actions";
import { Empty } from "../ui";

export default async function Review() {
  const now = new Date();
  const ws = weekStart(now);
  const store = getStore();
  const [items, slots, saved, audits] = await Promise.all([
    loadAllItems(),
    store.list("weekly_priorities", { eq: { week_start: ws } }),
    store.list("sunday_reviews", { eq: { week_start: ws } }),
    store.list("audit_events", { eq: { entity: "work_item" }, order: { column: "at", ascending: false }, limit: 100 }),
  ]);
  // Closed this week = items whose latest update (audit) set them done/dropped/deferred since Monday.
  const closedIds = new Set(audits.rows
    .filter((a) => String(a.at ?? "") >= ws && ["done", "dropped", "deferred"].includes(String((a.after as { status?: string } | null)?.status)))
    .map((a) => String(a.entity_id)));
  const r = buildReview(items, slots.rows.map((s) => ({ slot: Number(s.slot), item_id: (s.item_id as string) ?? null })), closedIds, now);
  const note = saved.rows[0];
  return (
    <main>
      <h1>Sunday Review</h1>
      <p>Week of {ws}. Facts come only from the register; nothing is assumed finished.</p>
      <div className="grid3">
        <div className="card"><div className="big">{r.prioritiesDone}/3</div>priorities done</div>
        <div className="card"><div className="big">{r.overdue.length}</div>overdue</div>
        <div className="card"><div className="big">{r.needsVerification}</div>unverified statuses</div>
        <div className="card"><div className="big">{r.missingNextAction}</div>missing next action</div>
      </div>
      <h2>This week’s three</h2>
      <ol>{r.priorities.map((p) => <li key={p.slot}>{p.item ? <>{p.item.title} {p.done ? "✓ done" : "— not done"}</> : <em>not chosen</em>}</li>)}</ol>
      <h2>Next 7 days</h2>
      {r.nextSevenDays.length === 0 ? <Empty>No fixed deadlines in the next 7 days.</Empty> :
        <ul>{r.nextSevenDays.map((i) => <li key={i.id}>{i.deadline} — <Link href={`/register/${i.id}`}>{i.title}</Link></li>)}</ul>}
      {r.overdue.length > 0 && <><h2>Overdue</h2><ul>{r.overdue.map((i) => <li key={i.id}>{i.deadline} — {i.title}</li>)}</ul></>}
      <h2>Do before Monday</h2>
      {r.prompts.length === 0 ? <Empty>Nothing outstanding.</Empty> : <ul>{r.prompts.map((p) => <li key={p}>{p}</li>)}</ul>}
      <h2>Your notes</h2>
      <form action={saveReview} className="grid">
        <label>What happened this week<textarea name="notes" rows={4} defaultValue={String(note?.notes ?? "")} maxLength={5000} /></label>
        <label>Decisions for next week<textarea name="decisions" rows={3} defaultValue={String(note?.decisions ?? "")} maxLength={5000} /></label>
        <button type="submit">Save review</button>
      </form>
    </main>
  );
}

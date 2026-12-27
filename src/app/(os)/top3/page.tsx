import { getStore } from "@/lib/store";
import { loadAllItems } from "@/lib/workload/data";
import { alwaysVisible, MAX_WEEKLY_PRIORITIES } from "@/lib/priorities";
import { weekStart } from "@/lib/workload/review";
import { isClosed } from "@/lib/workload/items";
import { setWeeklyPriorities } from "../actions";
import { Empty, ErrorBanner, ItemBadges } from "../ui";

export default async function Top3({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const now = new Date();
  const ws = weekStart(now);
  const [items, slots] = await Promise.all([
    loadAllItems(), getStore().list("weekly_priorities", { eq: { week_start: ws } }),
  ]);
  const open = items.filter((i) => !isClosed(i.status));
  const fixed = alwaysVisible(items, now);
  const byId = new Map(items.map((i) => [i.id, i]));
  return (
    <main>
      <h1>Weekly Top {MAX_WEEKLY_PRIORITIES}</h1>
      <p>Week starting {ws} (Monday, Asia/Karachi). Three strategic priorities only. Fixed deadlines stay visible below and never count against the three.</p>
      <ErrorBanner error={error} />
      <form action={setWeeklyPriorities} className="grid">
        {[1, 2, 3].map((n) => {
          const cur = slots.rows.find((r) => r.slot === n)?.item_id as string | undefined;
          return (
            <label key={n}>Priority {n}
              <select name={`slot${n}`} defaultValue={cur ?? ""}>
                <option value="">(not chosen)</option>
                {open.map((i) => <option key={i.id} value={i.id}>{i.title} ({i.company})</option>)}
              </select>
            </label>
          );
        })}
        <button type="submit">Save priorities</button>
      </form>
      <h2>Chosen</h2>
      {slots.rows.filter((r) => r.item_id).length === 0 ? <Empty>No priorities chosen for this week yet.</Empty> : (
        <ol>{[1, 2, 3].map((n) => {
          const id = slots.rows.find((r) => r.slot === n)?.item_id as string | undefined;
          const i = id ? byId.get(id) : undefined;
          return i ? <li key={n}><strong>{i.title}</strong> <ItemBadges i={i} /></li> : null;
        })}</ol>
      )}
      <h2>Fixed deadlines in the next 7 days ({fixed.length})</h2>
      {fixed.length === 0 ? <Empty>Nothing due in the next 7 days.</Empty> : (
        <ul>{fixed.map((i) => <li key={i.id}><strong>{i.title}</strong> — {i.deadline} ({i.company})</li>)}</ul>
      )}
    </main>
  );
}

import Link from "next/link";
import { loadAllItems } from "@/lib/workload/data";
import { bucketFor, deadlineInstant, deadlineReport, FOUNDER_TZ, type Bucket } from "@/lib/deadlines";
import { Empty, ItemBadges } from "../ui";

const LABELS: Record<Bucket, string> = {
  overdue: "Overdue", within_24h: "Within 24 hours", within_72h: "Within 72 hours",
  within_7d: "Within 7 days", later: "Later", no_date: "No date given",
};

function left(deadline: string, now: Date) {
  const h = Math.round((deadlineInstant(deadline).getTime() - now.getTime()) / 36e5);
  if (h < 0) return `${Math.ceil(-h / 24)}d overdue`;
  return h < 48 ? `${h}h left` : `${Math.floor(h / 24)}d left`;
}

export default async function Deadlines() {
  const now = new Date();
  const items = await loadAllItems();
  const groups = deadlineReport(items, now);
  const dated = (Object.keys(LABELS) as Bucket[]).some((b) => b !== "no_date" && groups[b].length);
  return (
    <main>
      <h1>Deadline Tracker</h1>
      <p>Dates are exactly as the founder stated them (end of day, {FOUNDER_TZ}). Items without a date are listed last, not guessed.</p>
      {!dated && <Empty>No dated items yet.</Empty>}
      {(Object.keys(LABELS) as Bucket[]).map((b) => groups[b].length === 0 ? null : (
        <section key={b} aria-labelledby={b}>
          <h2 id={b}>{LABELS[b]} ({groups[b].length})</h2>
          <div className="wrap"><table><tbody>{groups[b].map((i) => (
            <tr key={i.id}>
              <td><Link href={`/register/${i.id}`}>{i.title}</Link><br /><small>{i.company}</small></td>
              <td>{i.deadline ? <>{i.deadline}<br /><small>{left(i.deadline, now)}</small></> : "—"}</td>
              <td><ItemBadges i={i} /></td>
              <td>{bucketFor(i, now) === "no_date" ? "" : i.nextAction ?? <em>no next action</em>}</td>
            </tr>))}</tbody></table></div>
        </section>
      ))}
    </main>
  );
}

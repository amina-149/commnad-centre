import Link from "next/link";
import { getStore } from "@/lib/store";
import { loadAllItems } from "@/lib/workload/data";
import { alwaysVisible } from "@/lib/priorities";
import { missingNextAction, needsVerification, FOUNDER_TZ } from "@/lib/deadlines";
import { weekStart } from "@/lib/workload/review";
import { Empty } from "../ui";

export default async function Command() {
  const now = new Date();
  const ws = weekStart(now);
  const store = getStore();
  const [items, slots, opps, drafts, portfolio, nicat] = await Promise.all([
    loadAllItems(),
    store.list("weekly_priorities", { eq: { week_start: ws } }),
    store.list("opportunities", { limit: 100 }),
    store.list("content_drafts", { limit: 100 }),
    store.list("portfolio_items", { limit: 100 }),
    store.list("nicat_updates", { limit: 50 }),
  ]);
  const fixed = alwaysVisible(items, now);
  const byId = new Map(items.map((i) => [i.id, i]));
  const top = [1, 2, 3].map((n) => byId.get(String(slots.rows.find((r) => r.slot === n)?.item_id ?? "")));
  const openOpps = opps.rows.filter((o) => !["won", "lost", "parked"].includes(String(o.stage)));
  const stale = openOpps.filter((o) => o.next_action_date && String(o.next_action_date) < now.toISOString().slice(0, 10));
  const unverified = portfolio.rows.filter((p) => p.verification !== "verified").length;
  const published = portfolio.rows.filter((p) => p.visibility === "published").length;
  const nicatOpen = nicat.rows.filter((n) => n.state !== "submitted").length;
  const card = (n: number | string, label: string, href: string) => <Link href={href} className="card" style={{ textDecoration: "none", color: "inherit" }}><div className="big">{n}</div>{label}</Link>;
  return (
    <main>
      <h1>Founder Command Center</h1>
      <p>One screen of facts from the register, pipeline and portfolio. Times in {FOUNDER_TZ}.</p>
      <h2>Next 7 days, fixed deadlines</h2>
      {fixed.length === 0 ? <Empty>No fixed deadlines in the next 7 days.</Empty> : <ul>{fixed.map((i) => <li key={i.id}><strong>{i.deadline}</strong> — <Link href={`/register/${i.id}`}>{i.title}</Link> ({i.company})</li>)}</ul>}
      <h2>This week’s three</h2>
      <ol>{top.map((t, n) => <li key={n}>{t ? t.title : <em>not chosen — <Link href="/top3">choose</Link></em>}</li>)}</ol>
      <h2>Needs attention</h2>
      <div className="grid3">
        {card(missingNextAction(items).length, "items without next action", "/register")}
        {card(needsVerification(items).length, "unverified statuses", "/register")}
        {card(stale.length, "pipeline follow-ups past due", "/opportunities")}
        {card(nicatOpen, "NICAT updates to submit", "/nicat")}
        {card(unverified, `portfolio claims unverified (${published} public)`, "/portfolio")}
        {card(drafts.rows.filter((d) => d.state === "draft").length, "content drafts", "/content")}
      </div>
      <h2>Pipeline</h2>
      <p>{openOpps.length} open opportunities, {opps.rows.filter((o) => o.stage === "won").length} won (with evidence). <Link href="/opportunities">Open pipeline</Link></p>
    </main>
  );
}

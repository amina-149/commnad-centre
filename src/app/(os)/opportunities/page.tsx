import Link from "next/link";
import { getStore } from "@/lib/store";
import { OPP_STAGES, pipelineSummary } from "@/lib/growth/rules";
import { Empty, ErrorBanner } from "../ui";

export default async function Opportunities({ searchParams }: { searchParams: Promise<{ error?: string; q?: string }> }) {
  const { error, q } = await searchParams;
  const { rows, total } = await getStore().list("opportunities", {
    search: q ? { columns: ["name", "org"], q: q.slice(0, 100) } : undefined, order: { column: "next_action_date" }, limit: 100,
  });
  const by = pipelineSummary(rows);
  return (
    <main>
      <h1>Opportunity Pipeline</h1>
      <p>Clients, partnerships, events, awards, podcasts and grants. Every open item needs a next action; “Won” needs evidence.</p>
      <ErrorBanner error={error} />
      <form method="get" className="row" role="search"><label>Search<input name="q" defaultValue={q} /></label><button type="submit">Search</button><Link href="/opportunities/new">+ New</Link></form>
      {total === 0 ? <Empty>No opportunities yet. Add the first real one you are pursuing; none are pre-filled.</Empty> :
        OPP_STAGES.map((st) => by[st].length === 0 ? null : (
          <section key={st}><h2>{st} ({by[st].length})</h2>
            <div className="wrap"><table><tbody>{by[st].map((r) => (
              <tr key={r.id}>
                <td><Link href={`/opportunities/${r.id}`}>{String(r.name)}</Link><br /><small>{String(r.org ?? "")} {r.market ? `· ${r.market}` : ""} · {String(r.kind)}</small></td>
                <td>{String(r.next_action ?? "")}</td><td>{String(r.next_action_date ?? "")}</td>
              </tr>))}</tbody></table></div></section>))}
    </main>
  );
}

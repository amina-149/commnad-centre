import Link from "next/link";
import { getStore } from "@/lib/store";
import { CONTENT_STATES } from "@/lib/growth/rules";
import { Empty, ErrorBanner, Pill } from "../ui";

export default async function Content({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { rows } = await getStore().list("content_drafts", { order: { column: "planned_date" }, limit: 100 });
  return (
    <main>
      <h1>Content Calendar</h1>
      <ErrorBanner error={error} />
      <p><Link href="/content/new">+ New draft</Link></p>
      {rows.length === 0 ? <Empty>No drafts yet.</Empty> : CONTENT_STATES.map((st) => {
        const list = rows.filter((r) => r.state === st);
        return list.length === 0 ? null : (
          <section key={st}><h2>{st} ({list.length})</h2>
            <ul>{list.map((r) => <li key={r.id}><Link href={`/content/${r.id}`}>{String(r.title)}</Link> <Pill>{String(r.channel)}</Pill> {String(r.planned_date ?? "")}</li>)}</ul>
          </section>);
      })}
    </main>
  );
}

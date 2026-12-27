import Link from "next/link";
import { getStore } from "@/lib/store";
import { publishBlockers } from "@/lib/portfolio/rules";
import { unpublishPortfolioItem } from "../actions";
import { Empty, ErrorBanner, Pill } from "../ui";

export default async function Portfolio({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { rows } = await getStore().list("portfolio_items", { order: { column: "visibility", ascending: false }, limit: 100 });
  const published = rows.filter((r) => r.visibility === "published");
  return (
    <main>
      <h1>Portfolio CMS</h1>
      <p>Nothing is public until it is <strong>verified</strong> and has <strong>proof</strong>. {published.length} published, {rows.length - published.length} not public.</p>
      <ErrorBanner error={error} />
      <p><Link href="/portfolio/new">+ New item</Link></p>
      {rows.length === 0 ? <Empty>No portfolio items yet.</Empty> : (
        <div className="wrap"><table>
          <thead><tr><th>Item</th><th>Kind</th><th>Verification</th><th>Visibility</th><th>Publish check</th></tr></thead>
          <tbody>{rows.map((r) => {
            const b = publishBlockers({ verification: String(r.verification), evidence_url: String(r.evidence_url ?? ""), evidence_note: String(r.evidence_note ?? "") });
            return (
              <tr key={r.id}>
                <td><Link href={`/portfolio/${r.id}`}>{String(r.title)}</Link></td>
                <td>{String(r.kind)}</td>
                <td><Pill kind={r.verification === "verified" ? "" : "unv"}>{String(r.verification).replace("_", " ")}</Pill></td>
                <td>{String(r.visibility)}
                  {r.visibility === "published" && <form action={unpublishPortfolioItem}><input type="hidden" name="id" value={r.id} /><button className="ghost" type="submit">Unpublish</button></form>}
                </td>
                <td>{b.length ? <small>{b[0]}</small> : "Ready to publish"}</td>
              </tr>);
          })}</tbody></table></div>
      )}
    </main>
  );
}

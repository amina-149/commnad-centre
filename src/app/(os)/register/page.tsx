import Link from "next/link";
import { getStore } from "@/lib/store";
import { companyMap, loadCompanies } from "@/lib/workload/data";
import { toWorkItem, PRIORITIES, STATUSES } from "@/lib/workload/items";
import { Empty, ErrorBanner, ItemBadges } from "../ui";

const PAGE = 25;
type SP = { q?: string; status?: string; company?: string; priority?: string; page?: string; error?: string };

export default async function Register({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const eq: Record<string, string> = {};
  if (sp.status && STATUSES.includes(sp.status as never)) eq.status = sp.status;
  if (sp.priority && PRIORITIES.includes(sp.priority as never)) eq.priority = sp.priority;
  if (sp.company) eq.company_id = sp.company;
  const companies = await loadCompanies();
  // Single list query with the company join done in memory from one companies read: no N+1.
  const { rows, total } = await getStore().list("work_items", {
    eq, search: sp.q ? { columns: ["title", "next_action"], q: sp.q.slice(0, 100) } : undefined,
    order: { column: "deadline" }, limit: PAGE, offset: (page - 1) * PAGE,
  });
  const cm = companyMap(companies);
  const items = rows.map((r) => toWorkItem(r, cm));
  const pages = Math.max(1, Math.ceil(total / PAGE));
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const k of ["q", "status", "company", "priority"] as const) if (sp[k]) u.set(k, sp[k]!);
    u.set("page", String(p));
    return `/register?${u}`;
  };
  return (
    <main>
      <h1>Master Work Register</h1>
      <ErrorBanner error={sp.error} />
      <form method="get" className="row" role="search">
        <label>Search<input name="q" defaultValue={sp.q} placeholder="title or next action" /></label>
        <label>Status<select name="status" defaultValue={sp.status ?? ""}><option value="">any</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Priority<select name="priority" defaultValue={sp.priority ?? ""}><option value="">any</option>{PRIORITIES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Company<select name="company" defaultValue={sp.company ?? ""}><option value="">all</option>{companies.map((c) => <option key={c.id} value={c.id}>{String(c.name)}</option>)}</select></label>
        <button type="submit">Filter</button>
        <Link href="/register/new">+ New item</Link>
      </form>
      <p>{total} item(s). Items marked unverified come from the founder's overview and have not been confirmed.</p>
      {items.length === 0 ? <Empty>No items match. Clear the filters or add one.</Empty> : (
        <div className="wrap"><table>
          <thead><tr><th>Item</th><th>Company</th><th>Deadline</th><th>State</th><th>Next action</th></tr></thead>
          <tbody>{items.map((i) => (
            <tr key={i.id}>
              <td><Link href={`/register/${i.id}`}>{i.title}</Link></td>
              <td>{i.company}</td><td>{i.deadline ?? "none given"}</td>
              <td><ItemBadges i={i} /></td>
              <td>{i.nextAction ?? <em>missing</em>}</td>
            </tr>))}
          </tbody></table></div>
      )}
      <p className="row">
        {page > 1 && <Link href={qs(page - 1)}>← Previous</Link>}
        <span>Page {page} of {pages}</span>
        {page < pages && <Link href={qs(page + 1)}>Next →</Link>}
      </p>
    </main>
  );
}

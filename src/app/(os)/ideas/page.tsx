import { getStore } from "@/lib/store";
import { loadCompanies } from "@/lib/workload/data";
import { addIdea, setIdeaState } from "../actions";
import { CompanySelect, Empty, ErrorBanner, Pill } from "../ui";

const STATES = ["inbox", "approved", "scheduled", "delegated", "deferred", "rejected"];

export default async function Ideas({ searchParams }: { searchParams: Promise<{ error?: string; state?: string }> }) {
  const { error, state = "inbox" } = await searchParams;
  const [companies, { rows }] = await Promise.all([
    loadCompanies(),
    getStore().list("ideas", { eq: STATES.includes(state) ? { state } : {}, order: { column: "created_at", ascending: false }, limit: 50 }),
  ]);
  return (
    <main>
      <h1>Ideas Inbox</h1>
      <p>Capture here instead of starting. Ideas do not enter the Work Register until you approve them.</p>
      <ErrorBanner error={error} />
      <form action={addIdea} className="grid">
        <label>Idea<input name="title" required maxLength={300} /></label>
        <label>Notes<textarea name="description" rows={2} maxLength={1000} /></label>
        <div className="row">
          <label>Company<CompanySelect companies={companies} blank /></label>
          <label>Potential value<input name="potential_value" maxLength={200} /></label>
          <label>Effort<input name="effort_estimate" maxLength={100} /></label>
          <label>Review on<input type="date" name="review_date" /></label>
        </div>
        <button type="submit">Add to inbox</button>
      </form>
      <p className="row">{STATES.map((s) => <a key={s} href={`/ideas?state=${s}`}>{s === state ? <strong>{s}</strong> : s}</a>)}</p>
      {rows.length === 0 ? <Empty>No ideas in “{state}”.</Empty> : rows.map((r) => (
        <div className="card" key={r.id}>
          <strong>{String(r.title)}</strong> <Pill>{String(r.state)}</Pill>
          {r.description ? <p>{String(r.description)}</p> : null}
          <small>{[r.potential_value && `Value: ${r.potential_value}`, r.effort_estimate && `Effort: ${r.effort_estimate}`, r.review_date && `Review: ${r.review_date}`].filter(Boolean).join(" · ")}</small>
          <form action={setIdeaState} className="row">
            <input type="hidden" name="id" value={r.id} />
            <select name="state" defaultValue={String(r.state)} aria-label="State">{STATES.map((s) => <option key={s}>{s}</option>)}</select>
            <button className="ghost" type="submit">Move</button>
          </form>
        </div>
      ))}
    </main>
  );
}

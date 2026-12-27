import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { NICAT_STATES } from "@/lib/nicat/rules";
import { saveNicat } from "../../actions";
import { ErrorBanner } from "../../ui";

export default async function EditNicat({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const r = await getStore().get("nicat_updates", id);
  if (!r) notFound();
  const v = (k: string) => String(r[k] ?? "");
  return (
    <main>
      <h1>{String(r.label)}</h1>
      <ErrorBanner error={error} />
      <form action={saveNicat} className="grid">
        <input type="hidden" name="id" value={r.id} />
        <label>Month covered<input name="period" defaultValue={v("period")} placeholder="e.g. the month name and year" maxLength={60} /></label>
        <label>Progress (facts only)<textarea name="progress" rows={4} defaultValue={v("progress")} /></label>
        <label>Metrics you can show<textarea name="metrics" rows={2} defaultValue={v("metrics")} /></label>
        <label>Blockers<textarea name="blockers" rows={2} defaultValue={v("blockers")} /></label>
        <label>Next month<textarea name="next_steps" rows={2} defaultValue={v("next_steps")} /></label>
        <label>State<select name="state" defaultValue={v("state")}>{NICAT_STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>How/when sent (required for Submitted)<input name="submitted_note" defaultValue={v("submitted_note")} maxLength={500} /></label>
        <button type="submit">Save</button>
      </form>
    </main>
  );
}

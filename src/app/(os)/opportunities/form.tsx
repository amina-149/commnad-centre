import { MARKETS, OPP_KINDS, OPP_STAGES } from "@/lib/growth/rules";
import type { Row } from "@/lib/store/types";
import { saveOpportunity } from "../actions";

export function OppForm({ item }: { item?: Row }) {
  const v = (k: string) => (item?.[k] as string | null | undefined) ?? "";
  const sel = (name: string, opts: readonly string[], blank = false) => (
    <select name={name} defaultValue={v(name) || (blank ? "" : opts[0])}>{blank && <option value="">(none)</option>}{opts.map((o) => <option key={o}>{o}</option>)}</select>
  );
  return (
    <form action={saveOpportunity} className="grid">
      {item && <input type="hidden" name="id" value={item.id} />}
      <label>Name<input name="name" defaultValue={v("name")} required maxLength={200} /></label>
      <label>Organisation<input name="org" defaultValue={v("org")} maxLength={200} /></label>
      <div className="row">
        <label>Kind{sel("kind", OPP_KINDS)}</label><label>Market{sel("market", MARKETS, true)}</label><label>Stage{sel("stage", OPP_STAGES)}</label>
      </div>
      <label>Source link (where you found it, https)<input name="source_url" defaultValue={v("source_url")} placeholder="https://" /></label>
      <label>Value (only a figure someone actually stated)<input name="value_note" defaultValue={v("value_note")} maxLength={500} /></label>
      <label>Next action<input name="next_action" defaultValue={v("next_action")} maxLength={500} /></label>
      <label>Next action date<input type="date" name="next_action_date" defaultValue={v("next_action_date")} /></label>
      <label>Evidence (required for Won)<textarea name="evidence_note" rows={2} defaultValue={v("evidence_note")} maxLength={1000} /></label>
      <button type="submit">Save</button>
    </form>
  );
}

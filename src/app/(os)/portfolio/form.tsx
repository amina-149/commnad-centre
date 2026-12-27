import { KINDS, VERIFICATION } from "@/lib/portfolio/rules";
import type { Row } from "@/lib/store/types";
import { savePortfolioItem } from "../actions";

export function PortfolioForm({ item }: { item?: Row }) {
  const v = (k: string) => (item?.[k] as string | null | undefined) ?? "";
  return (
    <form action={savePortfolioItem} className="grid">
      {item && <input type="hidden" name="id" value={item.id} />}
      <label>Title<input name="title" defaultValue={v("title")} required maxLength={200} /></label>
      <div className="row">
        <label>Kind<select name="kind" defaultValue={v("kind") || "project"}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>Verification<select name="verification" defaultValue={v("verification") || "user_stated"}>{VERIFICATION.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>Visibility<select name="visibility" defaultValue={v("visibility") || "draft"}><option>draft</option><option>published</option></select></label>
      </div>
      <label>Summary (only what the proof supports)<textarea name="summary" rows={3} defaultValue={v("summary")} maxLength={2000} /></label>
      <label>Proof link (https)<input name="evidence_url" defaultValue={v("evidence_url")} placeholder="https://" /></label>
      <label>Proof note (where the document is kept)<textarea name="evidence_note" rows={2} defaultValue={v("evidence_note")} maxLength={1000} /></label>
      <label>Internal note (never public)<textarea name="internal_note" rows={2} defaultValue={v("internal_note")} maxLength={1000} /></label>
      <label>Trigger words, comma separated (copy that mentions them is blocked until verified)<input name="keywords" defaultValue={v("keywords")} maxLength={300} /></label>
      <button type="submit">Save</button>
    </form>
  );
}

import { CHANNELS, CONTENT_STATES } from "@/lib/growth/rules";
import type { Row } from "@/lib/store/types";
import { saveDraft } from "../actions";

export function DraftForm({ item }: { item?: Row }) {
  const v = (k: string) => (item?.[k] as string | null | undefined) ?? "";
  return (
    <form action={saveDraft} className="grid">
      {item && <input type="hidden" name="id" value={item.id} />}
      <label>Title<input name="title" defaultValue={v("title")} required maxLength={200} /></label>
      <div className="row">
        <label>Channel<select name="channel" defaultValue={v("channel") || "linkedin"}>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>State<select name="state" defaultValue={v("state") || "draft"}>{CONTENT_STATES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Planned date<input type="date" name="planned_date" defaultValue={v("planned_date")} /></label>
      </div>
      <label>Copy<textarea name="body" rows={10} defaultValue={v("body")} maxLength={10000} /></label>
      <label>Live post link (required for Posted)<input name="post_url" defaultValue={v("post_url")} placeholder="https://" /></label>
      <p><small>Approving is blocked while the copy mentions a claim that is not verified in the Portfolio. Nothing is posted automatically: you publish on the platform, then paste the link here.</small></p>
      <button type="submit">Save</button>
    </form>
  );
}

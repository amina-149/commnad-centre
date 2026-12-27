import type { WorkItem } from "@/lib/types";
import { PRIORITIES, STATUSES } from "@/lib/workload/items";
import type { Row } from "@/lib/store/types";

export function ErrorBanner({ error }: { error?: string }) {
  return error ? <p className="banner err" role="alert">{error}</p> : null;
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Pill({ children, kind = "" }: { children: React.ReactNode; kind?: string }) {
  return <span className={`pill ${kind}`}>{children}</span>;
}
export function ItemBadges({ i }: { i: WorkItem }) {
  return (
    <>
      <Pill kind={i.priority}>{i.priority}</Pill> <Pill>{i.status.replace("_", " ")}</Pill>{" "}
      {!i.statusVerified && <Pill kind="unv">unverified</Pill>}
    </>
  );
}
export function CompanySelect({ companies, value, name = "company_id", blank }: { companies: Row[]; value?: string; name?: string; blank?: boolean }) {
  return (
    <select name={name} defaultValue={value ?? ""} required={!blank}>
      {blank && <option value="">(none)</option>}
      {companies.map((c) => <option key={c.id} value={c.id}>{String(c.name)}</option>)}
    </select>
  );
}
export function ItemForm({ action, companies, item, companyId }: {
  action: (f: FormData) => Promise<void>; companies: Row[]; item?: WorkItem; companyId?: string;
}) {
  return (
    <form action={action} className="grid">
      {item && <input type="hidden" name="id" value={item.id} />}
      <label>Title<input name="title" defaultValue={item?.title} required maxLength={300} /></label>
      <label>Company<CompanySelect companies={companies} value={companyId} /></label>
      <label>Deadline (only if it is a real, stated date)<input type="date" name="deadline" defaultValue={item?.deadline ?? ""} /></label>
      <div className="row">
        <label>Priority<select name="priority" defaultValue={item?.priority ?? "normal"}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label>Status<select name="status" defaultValue={item?.status ?? "not_started"}>{STATUSES.map((p) => <option key={p}>{p}</option>)}</select></label>
      </div>
      <label>Next action (required while active)<input name="next_action" defaultValue={item?.nextAction ?? ""} maxLength={500} /></label>
      <label>Completion evidence (required for Done)<textarea name="completion_evidence" defaultValue={item?.completionEvidence ?? ""} rows={2} maxLength={1000} /></label>
      <label><span><input type="checkbox" name="status_verified" defaultChecked={item?.statusVerified} /> I confirm this status is accurate</span></label>
      <button type="submit">Save</button>
    </form>
  );
}

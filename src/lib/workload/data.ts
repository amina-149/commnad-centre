import { getStore } from "../store";
import type { Row } from "../store/types";
import { toWorkItem } from "./items";
import type { WorkItem } from "../types";

export async function loadCompanies(): Promise<Row[]> {
  return (await getStore().list("companies", { order: { column: "name" } })).rows;
}
export const companyMap = (cs: Row[]) => new Map(cs.map((c) => [c.id, String(c.name)]));

/** Fetches every work item in pages of 100 (the register is small; this avoids unbounded single reads). */
export async function loadAllItems(): Promise<WorkItem[]> {
  const store = getStore();
  const [companies, first] = await Promise.all([
    loadCompanies(), store.list("work_items", { order: { column: "deadline" }, limit: 100, offset: 0 }),
  ]);
  const rows = [...first.rows];
  while (rows.length < first.total) {
    const next = await store.list("work_items", { order: { column: "deadline" }, limit: 100, offset: rows.length });
    if (!next.rows.length) break;
    rows.push(...next.rows);
  }
  const cm = companyMap(companies);
  return rows.map((r) => toWorkItem(r, cm));
}

/** Append-only audit trail. Failure to write the audit row must not hide the original action's result. */
export async function audit(entity: string, entityId: string, action: string, before: unknown, after: unknown) {
  try {
    await getStore().insert("audit_events", { entity, entity_id: entityId, action, before, after });
  } catch (e) {
    console.error(JSON.stringify({ level: "error", msg: "audit.write_failed", entity, action, err: String(e) }));
  }
}

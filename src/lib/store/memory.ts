import { randomUUID } from "node:crypto";
import { COLUMN_RE, MAX_PAGE_SIZE, type ListOptions, type Row, type Store, type Table } from "./types";

type Data = Partial<Record<Table, Row[]>>;

/** Non-persistent store used when Supabase is not configured (local dev, previews, tests). */
export function createMemoryStore(initial: Data = {}): Store {
  const data: Data = {};
  for (const [t, rows] of Object.entries(initial)) data[t as Table] = rows.map((r) => ({ ...r }));
  const tbl = (t: Table) => (data[t] ??= []);

  return {
    mode: "memory",
    async list(table, opts: ListOptions = {}) {
      let rows = tbl(table).slice();
      for (const [c, v] of Object.entries(opts.eq ?? {})) {
        if (!COLUMN_RE.test(c)) throw new Error(`bad column ${c}`);
        rows = rows.filter((r) => (r[c] ?? null) === v);
      }
      const q = opts.search?.q.trim().toLowerCase();
      if (q && opts.search) {
        rows = rows.filter((r) => opts.search!.columns.some((c) => String(r[c] ?? "").toLowerCase().includes(q)));
      }
      if (opts.order) {
        const { column, ascending = true } = opts.order;
        rows.sort((a, b) => {
          const x = a[column], y = b[column];
          if (x == null && y == null) return 0;
          if (x == null) return 1; // nulls last
          if (y == null) return -1;
          return (x < y ? -1 : x > y ? 1 : 0) * (ascending ? 1 : -1);
        });
      }
      const total = rows.length;
      const offset = Math.max(0, opts.offset ?? 0);
      const limit = Math.min(opts.limit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE);
      return { rows: rows.slice(offset, offset + limit).map((r) => ({ ...r })), total };
    },
    async get(table, id) {
      const r = tbl(table).find((x) => x.id === id);
      return r ? { ...r } : null;
    },
    async insert(table, row) {
      const now = new Date().toISOString();
      const r = { created_at: now, updated_at: now, ...row, id: (row.id as string) ?? randomUUID() } as Row;
      tbl(table).push(r);
      return { ...r };
    },
    async update(table, id, patch) {
      const r = tbl(table).find((x) => x.id === id);
      if (!r) throw new Error(`${table}/${id} not found`);
      Object.assign(r, patch, { updated_at: new Date().toISOString() });
      return { ...r };
    },
  };
}

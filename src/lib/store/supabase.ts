import { COLUMN_RE, MAX_PAGE_SIZE, TABLES, type ListOptions, type Row, type Store, type Table } from "./types";

const TIMEOUT_MS = 8000;

function check(table: string): Table {
  if (!(TABLES as readonly string[]).includes(table)) throw new Error(`table ${table} not allowed`);
  return table as Table;
}
/** PostgREST filter values: strip characters with meaning in its grammar. Values are never interpolated into SQL. */
const clean = (s: string) => s.replace(/[,()*%\\"]/g, " ").trim();

/**
 * PostgREST adapter. Uses the service-role key, which must only exist on the server
 * (never prefix it with NEXT_PUBLIC_). Authorization is enforced by the app gate until
 * per-user Supabase Auth + RLS replaces it.
 */
export function createSupabaseStore(url: string, serviceKey: string, fetchImpl: typeof fetch = fetch): Store {
  const base = `${url.replace(/\/$/, "")}/rest/v1`;
  const headers = (extra: Record<string, string> = {}) => ({
    apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json", ...extra,
  });

  async function call(path: string, init: RequestInit, retry = false): Promise<Response> {
    try {
      const res = await fetchImpl(`${base}${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) {
        // Do not echo the response body to callers: it can contain schema details.
        throw new Error(`supabase ${init.method ?? "GET"} ${path.split("?")[0]} failed: ${res.status}`);
      }
      return res;
    } catch (e) {
      if (retry && (e instanceof DOMException || (e instanceof Error && /fetch failed|5\d\d/.test(e.message)))) {
        return call(path, init, false); // one retry, reads only
      }
      throw e;
    }
  }

  return {
    mode: "supabase",
    async list(t, opts: ListOptions = {}) {
      const table = check(t);
      const p = new URLSearchParams({ select: "*" });
      for (const [c, v] of Object.entries(opts.eq ?? {})) {
        if (!COLUMN_RE.test(c)) throw new Error(`bad column ${c}`);
        p.append(c, v === null ? "is.null" : `eq.${v}`);
      }
      const q = opts.search ? clean(opts.search.q) : "";
      if (q && opts.search) {
        for (const c of opts.search.columns) if (!COLUMN_RE.test(c)) throw new Error(`bad column ${c}`);
        p.append("or", `(${opts.search.columns.map((c) => `${c}.ilike.*${q}*`).join(",")})`);
      }
      if (opts.order) {
        if (!COLUMN_RE.test(opts.order.column)) throw new Error("bad order column");
        p.set("order", `${opts.order.column}.${opts.order.ascending === false ? "desc" : "asc"}.nullslast`);
      }
      const limit = Math.min(opts.limit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE);
      const offset = Math.max(0, opts.offset ?? 0);
      const res = await call(`/${table}?${p}`, {
        method: "GET",
        headers: headers({ Prefer: "count=exact", Range: `${offset}-${offset + limit - 1}`, "Range-Unit": "items" }),
      }, true);
      const rows = (await res.json()) as Row[];
      const total = Number(res.headers.get("content-range")?.split("/")[1] ?? rows.length);
      return { rows, total: Number.isFinite(total) ? total : rows.length };
    },
    async get(t, id) {
      const table = check(t);
      const res = await call(`/${table}?id=eq.${encodeURIComponent(id)}&select=*`, { method: "GET", headers: headers() }, true);
      return ((await res.json()) as Row[])[0] ?? null;
    },
    async insert(t, row) {
      const table = check(t);
      const res = await call(`/${table}`, { method: "POST", headers: headers({ Prefer: "return=representation" }), body: JSON.stringify(row) });
      return ((await res.json()) as Row[])[0];
    },
    async update(t, id, patch) {
      const table = check(t);
      const res = await call(`/${table}?id=eq.${encodeURIComponent(id)}`, {
        method: "PATCH", headers: headers({ Prefer: "return=representation" }), body: JSON.stringify(patch),
      });
      const r = ((await res.json()) as Row[])[0];
      if (!r) throw new Error(`${table}/${id} not found`);
      return r;
    },
  };
}

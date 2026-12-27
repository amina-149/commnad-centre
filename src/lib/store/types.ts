/** Tables the app may touch. The Supabase adapter refuses anything not on this list (no dynamic table names). */
export const TABLES = [
  "companies", "work_items", "weekly_priorities", "ideas", "audit_events", "sunday_reviews",
  "portfolio_items", "opportunities", "content_drafts", "nicat_updates",
] as const;
export type Table = (typeof TABLES)[number];

export type Row = { id: string } & Record<string, unknown>;
export type Scalar = string | number | boolean | null;

export interface ListOptions {
  /** Exact-match filters. Column names are validated against /^[a-z_]+$/. */
  eq?: Record<string, Scalar>;
  /** Case-insensitive substring search over these columns. */
  search?: { columns: string[]; q: string };
  order?: { column: string; ascending?: boolean };
  limit?: number;
  offset?: number;
}

export interface Store {
  readonly mode: "supabase" | "memory";
  list(table: Table, opts?: ListOptions): Promise<{ rows: Row[]; total: number }>;
  get(table: Table, id: string): Promise<Row | null>;
  insert(table: Table, row: Record<string, unknown>): Promise<Row>;
  update(table: Table, id: string, patch: Record<string, unknown>): Promise<Row>;
}

export const MAX_PAGE_SIZE = 100;
export const COLUMN_RE = /^[a-z_]+$/;

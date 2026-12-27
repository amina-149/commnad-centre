import { unverifiedMentions } from "../portfolio/rules";
import type { Row } from "../store/types";

export const OPP_KINDS = ["client_lead", "partnership", "event", "award", "podcast", "grant", "speaking", "publication"] as const;
export const OPP_STAGES = ["identified", "researching", "contacted", "meeting", "proposal", "won", "lost", "parked"] as const;
export const MARKETS = ["US", "UK", "Europe", "UAE", "Saudi Arabia", "Pakistan", "Other"] as const;
export const CHANNELS = ["linkedin", "instagram", "youtube", "blog", "email"] as const;
export const CONTENT_STATES = ["draft", "approved", "posted"] as const;

export interface OppInput {
  name: string; org: string; kind: string; market: string; stage: string; source_url: string;
  value_note: string; next_action: string; next_action_date: string; evidence_note: string;
}
const OPEN = ["identified", "researching", "contacted", "meeting", "proposal"];

export function validateOpportunity(i: OppInput): string[] {
  const e: string[] = [];
  if (!i.name.trim()) e.push("Name is required.");
  if (!(OPP_KINDS as readonly string[]).includes(i.kind)) e.push("Invalid kind.");
  if (!(OPP_STAGES as readonly string[]).includes(i.stage)) e.push("Invalid stage.");
  if (i.market && !(MARKETS as readonly string[]).includes(i.market)) e.push("Invalid market.");
  if (i.source_url && !/^https:\/\//i.test(i.source_url)) e.push("Source link must start with https://");
  if (i.next_action_date && !/^\d{4}-\d{2}-\d{2}$/.test(i.next_action_date)) e.push("Next action date must be YYYY-MM-DD.");
  if (OPEN.includes(i.stage) && !i.next_action.trim()) e.push("Open opportunities need a next action.");
  if (i.stage === "won" && !i.evidence_note.trim()) e.push("Won needs evidence (contract, PO or signed email) so revenue is never assumed.");
  return e;
}

export interface DraftInput { channel: string; title: string; body: string; state: string; planned_date: string; post_url: string }

/** Blockers for moving a draft to approved/posted. Unverified claims in the copy always block. */
export function draftBlockers(i: DraftInput, portfolio: Row[]): string[] {
  const e: string[] = [];
  if (!i.title.trim()) e.push("Title is required.");
  if (!(CHANNELS as readonly string[]).includes(i.channel)) e.push("Invalid channel.");
  if (!(CONTENT_STATES as readonly string[]).includes(i.state)) e.push("Invalid state.");
  if (i.planned_date && !/^\d{4}-\d{2}-\d{2}$/.test(i.planned_date)) e.push("Planned date must be YYYY-MM-DD.");
  if (i.state !== "draft") {
    const m = unverifiedMentions(`${i.title}\n${i.body}`, portfolio);
    if (m.length) e.push(`Copy mentions unverified claim(s): ${m.join("; ")}. Verify them in the Portfolio or remove them.`);
    if (!i.body.trim()) e.push("Body is empty.");
  }
  if (i.state === "posted" && !/^https:\/\//i.test(i.post_url)) e.push("Posted needs the live post link (https).");
  return e;
}

export function pipelineSummary(rows: Row[]) {
  const by: Record<string, Row[]> = {};
  for (const s of OPP_STAGES) by[s] = [];
  for (const r of rows) (by[String(r.stage)] ??= []).push(r);
  return by;
}

import type { Row } from "../store/types";

export const KINDS = ["project", "case_study", "award", "recognition", "client", "testimonial", "metric"] as const;
export const VERIFICATION = ["user_stated", "verified", "rejected"] as const;

export interface PortfolioInput {
  kind: string; title: string; summary: string; evidence_url: string; evidence_note: string;
  keywords: string; verification: string; visibility: string;
}

/**
 * Verified-only publish gate. An item can be public only if the founder marked it verified AND
 * attached proof (a link or a note on where the proof lives). Used by the UI and by the DB constraint.
 */
export function publishBlockers(i: Pick<PortfolioInput, "verification" | "evidence_url" | "evidence_note">): string[] {
  const b: string[] = [];
  if (i.verification !== "verified") b.push("Only verified items can be published.");
  if (!i.evidence_url.trim() && !i.evidence_note.trim()) b.push("Attach proof (link or where the document is kept) before publishing.");
  if (i.evidence_url.trim() && !/^https:\/\//i.test(i.evidence_url.trim())) b.push("Evidence link must start with https://");
  return b;
}

export function validatePortfolio(i: PortfolioInput): string[] {
  const e: string[] = [];
  if (!i.title.trim()) e.push("Title is required.");
  if (!(KINDS as readonly string[]).includes(i.kind)) e.push("Invalid kind.");
  if (!(VERIFICATION as readonly string[]).includes(i.verification)) e.push("Invalid verification state.");
  if (!["draft", "published"].includes(i.visibility)) e.push("Invalid visibility.");
  if (i.visibility === "published") e.push(...publishBlockers(i));
  return e;
}

export const keywordsOf = (row: Row): string[] =>
  String(row.keywords ?? "").split(",").map((k) => k.trim().toLowerCase()).filter((k) => k.length >= 3);

/** Names of non-verified portfolio items whose keywords appear in `text`. Used to block unsafe copy. */
export function unverifiedMentions(text: string, items: Row[]): string[] {
  const t = text.toLowerCase();
  return items
    .filter((r) => r.verification !== "verified")
    .filter((r) => keywordsOf(r).some((k) => t.includes(k)))
    .map((r) => String(r.title));
}

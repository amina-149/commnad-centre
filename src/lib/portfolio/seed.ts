import type { Row } from "../store/types";

/**
 * Claims the founder has stated but not proven. Loaded as user_stated + draft: they cannot be published
 * until proof is attached and she marks them verified. Wording is hers, not embellished.
 */
const STATED: [string, string, string, string][] = [
  ["award", "FAO AMR Project Competition 2025 winner", "fao,amr project", "Founder-stated; awaiting proof"],
  ["recognition", "NICAT Cohort 7", "nicat", "Founder-stated; incubated at NICAT. Do not imply formal government ties"],
  ["recognition", "See Pakistan 2026 Top 100", "see pakistan", "Founder-stated; awaiting proof"],
  ["recognition", "AeroFusion 2026 participant", "aerofusion", "Founder-stated; awaiting proof"],
  ["recognition", "Former Director, CTS Tech Summit 2", "cts tech summit", "Founder-stated; awaiting proof"],
  ["metric", "AI automation delivered for 50+ companies", "50+ companies,50 companies", "Founder-stated; needs a client list or invoices as proof"],
];

export function portfolioSeed(): Row[] {
  return STATED.map(([kind, title, keywords, note], n) => ({
    id: `PF-${String(n + 1).padStart(3, "0")}`, kind, title, summary: "", keywords,
    evidence_url: null, evidence_note: null, internal_note: note, verification: "user_stated", visibility: "draft", published_at: null,
    created_at: "2026-12-27T00:00:00.000Z", updated_at: "2026-12-27T00:00:00.000Z",
  }));
}

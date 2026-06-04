// Domain model and content for the Common Paper Mutual NDA (Version 1.0).
//
// The Standard Terms below are reproduced from the Common Paper Mutual NDA,
// which is free to use and modify under CC BY 4.0
// (https://creativecommons.org/licenses/by/4.0/). Source template lives in the
// repository at templates/Mutual-NDA.md.

export interface Party {
  company: string;
  signatoryName: string;
  title: string;
  noticeAddress: string;
}

export type MndaTerm =
  | { kind: "expires"; years: number }
  | { kind: "untilTerminated" };

export type ConfidentialityTerm =
  | { kind: "years"; years: number }
  | { kind: "perpetuity" };

export interface NdaFormData {
  party1: Party;
  party2: Party;
  purpose: string;
  effectiveDate: string; // ISO yyyy-mm-dd from a date input
  mndaTerm: MndaTerm;
  confidentialityTerm: ConfidentialityTerm;
  governingLaw: string; // e.g. "Delaware"
  jurisdiction: string; // e.g. "New Castle, Delaware"
}

const emptyParty = (): Party => ({
  company: "",
  signatoryName: "",
  title: "",
  noticeAddress: "",
});

export const defaultFormData: NdaFormData = {
  party1: emptyParty(),
  party2: emptyParty(),
  purpose:
    "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: { kind: "expires", years: 1 },
  confidentialityTerm: { kind: "years", years: 1 },
  governingLaw: "",
  jurisdiction: "",
};

// ---------------------------------------------------------------------------
// Formatting helpers — shared by the on-screen preview and the PDF renderer so
// the two never drift apart.
// ---------------------------------------------------------------------------

/** Returns `value` if non-empty, otherwise a bracketed placeholder. */
export function orPlaceholder(value: string, placeholder: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : `[${placeholder}]`;
}

/** Formats an ISO date (yyyy-mm-dd) as e.g. "January 2, 2026". */
export function formatEffectiveDate(iso: string): string {
  if (!iso) return "[Effective Date]";
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function mndaTermText(term: MndaTerm): string {
  if (term.kind === "untilTerminated") {
    return "Continues until terminated in accordance with the terms of the MNDA.";
  }
  const years = term.years === 1 ? "1 year" : `${term.years} years`;
  return `Expires ${years} from the Effective Date.`;
}

export function confidentialityTermText(term: ConfidentialityTerm): string {
  if (term.kind === "perpetuity") {
    return "In perpetuity.";
  }
  const years = term.years === 1 ? "1 year" : `${term.years} years`;
  return (
    `${years} from the Effective Date, but in the case of trade secrets, until ` +
    "the Confidential Information is no longer considered a trade secret under " +
    "applicable laws."
  );
}


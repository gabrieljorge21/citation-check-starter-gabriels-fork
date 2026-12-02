import { normalize } from "./normalize";

export type CitationFailure = "too_short" | "wrong_page" | "not_found";

export type Citation = { start: number; end: number } | { reason: CitationFailure };

const MIN_QUOTE_LENGTH = 20;
const PAGE_BREAK = "\f";

export function verifyCitation(pageText: string, quote: string): Citation {
  // The length rule is checked before any search.
  if (quote.trim().length < MIN_QUOTE_LENGTH) return { reason: "too_short" };

  const needle = normalize(quote).text;

  // Step 1: this page is the text before the first form feed.
  const firstBreak = pageText.indexOf(PAGE_BREAK);
  const pageEnd = firstBreak < 0 ? pageText.length : firstBreak;

  // A match on this page wins over a later page.
  const page = normalize(pageText, 0, pageEnd);
  const k = page.text.indexOf(needle);
  if (k >= 0) {
    return { start: page.starts[k], end: page.ends[k + needle.length - 1] };
  }

  // Later pages: each one is normalized on its own.
  let from = pageEnd;
  while (from < pageText.length) {
    from += 1; // skip the form feed
    const next = pageText.indexOf(PAGE_BREAK, from);
    const to = next < 0 ? pageText.length : next;
    if (normalize(pageText, from, to).text.includes(needle)) return { reason: "wrong_page" };
    from = to;
  }

  return { reason: "not_found" };
}

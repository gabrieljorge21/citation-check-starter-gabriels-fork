export type Citation = { start: number; end: number } | { reason: string };

export function verifyCitation(pageText: string, quote: string): Citation {
  const start = pageText.indexOf(quote);
  if (start < 0) return { reason: "not_found" };
  return { start, end: start + quote.length };
}

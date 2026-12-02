export type Normalized = {
  /** Normalized text. */
  text: string;
  /** For each char of `text`, the index in the original string where it starts. */
  starts: number[];
  /** For each char of `text`, the exclusive index in the original string where it ends. */
  ends: number[];
};

const LIGATURES: Record<string, string> = {
  "ﬁ": "fi", // ﬁ
  "ﬂ": "fl", // ﬂ
  "ﬀ": "ff", // ﬀ
  "ﬃ": "ffi", // ﬃ
  "ﬄ": "ffl", // ﬄ
};

const QUOTES: Record<string, string> = {
  "“": '"', // “
  "”": '"', // ”
  "„": '"', // „
  "«": '"', // «
  "»": '"', // »
  "‘": "'", // ‘
  "’": "'", // ’
  "‚": "'", // ‚
  "‹": "'", // ‹
  "›": "'", // ›
};

function isSpace(c: string): boolean {
  return c === " " || c === "\t" || c === "\n" || c === "\r";
}

/** Length of the line break at `i` (`\n` or `\r\n`), or 0 if there is none. */
function lineBreakAt(text: string, i: number, to: number): number {
  if (i < to && text[i] === "\n") return 1;
  if (i + 1 < to && text[i] === "\r" && text[i + 1] === "\n") return 2;
  return 0;
}

/**
 * Normalizes `text[from, to)` (README steps 2–5) and keeps, for every output
 * char, the span of original chars it came from.
 */
export function normalize(text: string, from = 0, to = text.length): Normalized {
  const out: string[] = [];
  const starts: number[] = [];
  const ends: number[] = [];

  const emit = (s: string, start: number, end: number) => {
    for (const ch of s) {
      out.push(ch);
      starts.push(start);
      ends.push(end);
    }
  };

  let i = from;
  while (i < to) {
    const c = text[i];

    // Step 2: drop a hyphen immediately followed by a line break, and the break.
    if (c === "-") {
      const lb = lineBreakAt(text, i + 1, to);
      if (lb > 0) {
        i += 1 + lb;
        continue;
      }
    }

    // Step 5: collapse whitespace runs into one space. Merging with a previous
    // space also covers runs that were split by a removed hyphen break.
    if (isSpace(c)) {
      const last = out.length - 1;
      if (last >= 0 && out[last] === " ") {
        ends[last] = i + 1;
      } else {
        emit(" ", i, i + 1);
      }
      i++;
      continue;
    }

    // Steps 3 and 4: ligatures and typographic quotes.
    emit(LIGATURES[c] ?? QUOTES[c] ?? c, i, i + 1);
    i++;
  }

  // Step 5: trim both ends.
  let lo = 0;
  let hi = out.length;
  if (lo < hi && out[lo] === " ") lo++;
  if (hi > lo && out[hi - 1] === " ") hi--;

  return {
    text: out.slice(lo, hi).join(""),
    starts: starts.slice(lo, hi),
    ends: ends.slice(lo, hi),
  };
}

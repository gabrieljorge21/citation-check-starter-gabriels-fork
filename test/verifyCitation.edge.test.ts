import { describe, expect, it } from "vitest";
import { normalize } from "../src/normalize";
import { verifyCitation } from "../src/verifyCitation";

/** Asserts a match and returns the original slice it covers. */
function matched(pageText: string, quote: string): string {
  const r = verifyCitation(pageText, quote);
  if (!("start" in r)) throw new Error(`expected a match, got ${JSON.stringify(r)}`);
  return pageText.slice(r.start, r.end);
}

describe("normalize", () => {
  it("removes a hyphen before \\n and \\r\\n without adding a space", () => {
    expect(normalize("recogni-\ntion").text).toBe("recognition");
    expect(normalize("recogni-\r\ntion").text).toBe("recognition");
  });

  it("keeps a hyphen inside a word", () => {
    expect(normalize("a well-known fact").text).toBe("a well-known fact");
  });

  it("keeps a hyphen followed by a space before the line break", () => {
    expect(normalize("pre- \nfix").text).toBe("pre- fix");
  });

  it("expands ligatures", () => {
    expect(normalize("ﬁ ﬂ ﬀ ﬃ ﬄ").text).toBe("fi fl ff ffi ffl");
  });

  it("replaces typographic quotes", () => {
    expect(normalize("“”„«»").text).toBe('"""""');
    expect(normalize("‘’‚‹›").text).toBe("'''''");
  });

  it("collapses whitespace runs and trims", () => {
    expect(normalize("  a \t\r\n  b\n\n").text).toBe("a b");
  });

  it("collapses whitespace on both sides of a removed hyphen break", () => {
    expect(normalize("a -\n b").text).toBe("a b");
  });

  it("maps every output char back to the original", () => {
    const n = normalize(" oﬃce ");
    expect(n.text).toBe("office");
    expect(n.starts).toEqual([1, 2, 2, 2, 3, 4]);
    expect(n.ends).toEqual([2, 3, 3, 3, 4, 5]);
  });
});

describe("verifyCitation edge cases", () => {
  const sentence = "The inlet valve was replaced in March.";

  it("returns too_short under 20 trimmed chars, even if the text has it", () => {
    expect(verifyCitation(sentence, "   inlet valve was   ")).toEqual({ reason: "too_short" });
    expect(verifyCitation(sentence, "inlet valve was rep")).toEqual({ reason: "too_short" }); // 19
    expect(verifyCitation(sentence, "inlet valve was repl")).toEqual({ start: 4, end: 24 }); // 20
  });

  it("matches with CRLF line-break hyphens and spans the removed chars", () => {
    const pageText = "See the recogni-\r\ntion threshold is stated.";
    expect(matched(pageText, "the recognition threshold is stated")).toBe(
      "the recogni-\r\ntion threshold is stated",
    );
  });

  it("is case-sensitive and exact", () => {
    expect(verifyCitation(sentence, "the inlet valve was replaced")).toEqual({ reason: "not_found" });
    expect(verifyCitation(sentence, "The inlet valve was replced")).toEqual({ reason: "not_found" });
  });

  it("matches across ligatures and typographic quotes in either side", () => {
    const pageText = "He said “the eﬀect is signiﬁcant” twice.";
    expect(matched(pageText, '"the effect is significant"')).toBe(
      "“the eﬀect is signiﬁcant”",
    );
    expect(matched("the effect is significant here", "the eﬀect is signiﬁcant")).toBe(
      "the effect is significant",
    );
  });

  it("covers the whole ligature when a match starts or ends inside it", () => {
    const pageText = "aﬃxed wording is long enough here";
    // normalized: "affixed wording ..."; the quote starts at the second "f".
    expect(matched(pageText, "fixed wording is long enough")).toBe(
      "ﬃxed wording is long enough",
    );
  });

  it("only searches the text before the first form feed", () => {
    const pageText = `${sentence}\fOperating pressure is 40 psi at the inlet.`;
    expect(verifyCitation(pageText, "Operating pressure is 40 psi")).toEqual({ reason: "wrong_page" });
  });

  it("finds wrong_page on any later page", () => {
    const pageText = `${sentence}\fpage two\fOperating pressure is 40 psi at the inlet.`;
    expect(verifyCitation(pageText, "Operating pressure is 40 psi")).toEqual({ reason: "wrong_page" });
  });

  it("does not join the current page with the next one", () => {
    const pageText = "Operating pressure is\f40 psi at the inlet.";
    expect(verifyCitation(pageText, "Operating pressure is 40 psi")).toEqual({ reason: "not_found" });
  });

  it("prefers a match on this page over a later page", () => {
    const pageText = `${sentence}\f${sentence}`;
    expect(verifyCitation(pageText, "The inlet valve was replaced")).toEqual({ start: 0, end: 28 });
  });

  it("returns original indexes when the page has leading whitespace", () => {
    const pageText = "\n\n   Operating   pressure\tis 40 psi.";
    expect(matched(pageText, "Operating pressure is 40 psi")).toBe(
      "Operating   pressure\tis 40 psi",
    );
  });

  it("returns not_found when the quote is nowhere", () => {
    expect(verifyCitation(`${sentence}\fanother page`, "This sentence is not anywhere")).toEqual({
      reason: "not_found",
    });
  });
});

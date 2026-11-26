import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verifyCitation } from "../src/verifyCitation";

function page(name: string): string {
  return readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8");
}

describe("verifyCitation", () => {
  it("returns offsets for an exact quote on the page", () => {
    const pageText = page("text-layer.txt");
    const quote = "Operating pressure is 40 psi at the inlet";
    expect(verifyCitation(pageText, quote)).toEqual({ start: 39, end: 80 });
  });

  it("matches a word split by a line-break hyphen", () => {
    const pageText = page("hyphenated.txt");
    const quote = "the recognition threshold is stated";
    expect(verifyCitation(pageText, quote)).toEqual({ start: 4, end: 41 });
  });

  it("matches a quote split across lines", () => {
    const pageText = page("split-lines.txt");
    const quote = "Operating pressure is 40 psi at the inlet";
    expect(verifyCitation(pageText, quote)).toEqual({ start: 0, end: 41 });
  });
});

# Citation check

`verifyCitation(pageText, quote)` finds a quote on one page of text.

When the quote is on that page it returns `{ start, end }`. Both numbers are indexes into the original `pageText`, and `end` is exclusive. The span includes original characters that normalization removes or joins, such as a line-break hyphen and its newline.

When it does not match, it returns `{ reason }`:

| Reason | When |
| --- | --- |
| `too_short` | `quote.trim().length` is under 20 |
| `wrong_page` | The quote is not on this page, but it is on a later page in the same string |
| `not_found` | The quote is not on this page or a later one |

## Normalization

Use the same steps for the page and for the quote. After that the match is exact and case-sensitive. Do not use edit distance, stemming, or a similarity score.

1. If `pageText` contains a form feed (`\f`), this page is only the text before the first one. Text after it belongs to the next page. Indexes still refer to the original string. A match on this page wins over a later page.
2. Remove a hyphen that is immediately followed by a line break (`\n` or `\r\n`). Remove the hyphen and the line break. Do not replace them with a space. A hyphen inside a word, such as `well-known`, stays.
3. Replace the ligatures `ﬁ` `ﬂ` `ﬀ` `ﬃ` `ﬄ` with `fi` `fl` `ff` `ffi` `ffl`.
4. Replace `“”„«»` with `"` and `‘’‚‹›` with `'`.
5. Collapse each run of spaces, tabs, and line breaks to a single space, then trim both ends.

Check the length rule before searching. A quote that is too short is `too_short` even when the text contains it.

## Limits

No model calls, no network, and no new dependencies. This is ordinary code.

## Run

```bash
pnpm install
pnpm test
```

The exact-quote test passes. The line-break hyphen test and the split-line test fail with the current implementation. Fixtures for those three cases are in `fixtures/`.

## Submitting your work

Fork this repository and clone your fork before the session. At the end of the session, commit your work and push it to your fork, then share the link to your fork.

Do not open a pull request against this repository.

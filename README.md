# Korasiku コラシク

Finds every place where any of thousands of names or terms appears in a text, also when a term is misspelled: for highlighting, linking, tagging and moderation.

The name is Corasick as Japanese says it, コラシック, cut a little short. Margaret Corasick and Alfred Aho published the Aho–Corasick method of searching for many words at once in 1975. She has nothing to do with this package. Nothing is published yet.

## Example

```ts
import { findTerms, termFinder } from "@johnmorrisdotca/korasiku";

findTerms("Die Straße nach New\nYork", ["strasse", "new york"]);
// [ { term: "strasse", index: 0, start: 4, end: 10, edits: 0 },
//   { term: "new york", index: 1, start: 16, end: 24, edits: 0 } ]

// Make a long list ready once, and search as many texts as you like.
const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
finder.find("Mr. Darcey bowed."); // [ { term: "Darcy", index: 1, start: 4, end: 10, edits: 1 } ]
```

`start` and `end` are offsets into the text as given: `text.slice(start, end)` is the match.

| Option          | Default     | What it does                                                                                                                            |
| --------------- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `wholeWords`    | `true`      | Only whole words. Japanese, Chinese and Thai need no spaces around a match; a katakana term is not found inside a longer katakana word. |
| `ignoreCase`    | `true`      | Capital and small letters are the same, also `ß` and `ss`.                                                                              |
| `ignoreAccents` | `false`     | `Zurich` finds `Zürich`.                                                                                                                |
| `plurals`       | `false`     | Also the term with `s`, `es` or `ies` (English).                                                                                        |
| `overlap`       | `"longest"` | Matches that do not overlap, or `"all"`.                                                                                                |
| `edits`         | `0`         | Typing mistakes allowed: a number, a function of the term, or `"auto"` (none below 5 characters, one from 5, two from 9).               |
| `keepCapitals`  | `true`      | With edits, a term that starts with a capital does not match a word that starts with a small letter.                                    |

Any run of spaces or line breaks matches a space in a term, and curly apostrophes match straight ones.

## Results so far

Trial results, measured on a busy computer and so provisional. The tables are in [TRIAL.md](TRIAL.md).

- With typos and 1,000 or more terms, 40 to 60 times faster than the best other way we found on npm.
- Right on 34 of 34 cases of capitals, accents, offsets, overlaps, line breaks and Japanese; the best other package on 23.
- Not faster than one big regular expression for exact search.
- 4.3 kB minified and gzipped, no dependencies.

## What it does not do

- Matches with edits are fewest character edits, not sound or meaning. With thousands of short names, many ordinary words are one edit from a name: use a higher limit (`edits: (term) => (term.length >= 8 ? 1 : 0)`).
- A misspelled first letter that changes the capital (`paris` for `Paris`) is not found with edits unless `keepCapitals` is `false`.
- No word forms but the English plurals. No Turkish dotless i rules. No half-width or full-width folding beyond what the Unicode forms give.
- Edits are counted in UTF-16 units, so a character outside the basic plane counts as two.
- No streaming, no saving of a prepared list, and no adding of terms to a finder.

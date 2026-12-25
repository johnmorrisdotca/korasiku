# Trial: korasiku

The record of the trial that came before the package. Its figures are those of the trial; current ones are in
[How it compares](docs/guides/comparison.md).

Problem: find every place where any of thousands of names or terms appears in a text, also when a term is misspelled.

## What "better" means (written before any code, 24 December 2026)

| Measure                                                                                   | Worth building if                                                                                                                                   | Not worth building if                                                                             |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Right results, exact: folding, offsets, whole words, overlaps, phrases, Japanese, plurals | every case right, and every package compared gets some of them wrong or needs the caller to write the missing part                                  | one JavaScript package already gets them right                                                    |
| Speed, exact, 1,000 terms and more                                                        | search at least 3 times faster than one big regular expression, and no more than 1.5 times slower than the fastest package that gives right results | the big regular expression or a package with right results is as fast or faster by more than that |
| Typos: right and wrong matches on real text                                               | with the default rule, at least 85% of one-edit misspellings of terms of 5 characters or more are found, and at least 90% of all matches are right  | the default rule cannot reach both                                                                |
| Typos: speed with 1,000 terms and more                                                    | at least 10 times faster than the best existing way                                                                                                 | less than 3 times faster                                                                          |
| Size in a browser                                                                         | 8 kB or less, minified and gzipped                                                                                                                  | more than 20 kB                                                                                   |

## The rivals

Looked up on 24 December 2026. Downloads are npm's for the week to 22 December (PyPI and crates.io count differently). Size is our bundle of the package, minified and gzipped.

| Package | Version, released | Weekly downloads | Size | Licence | What it promises |
|---|---|---|---|---|---|
| one big regular expression | built in | — | 0 | — | what most people write |
| modern-ahocorasick | 3.3.0, 23 Sep 2026 | 2,671,352 | 9.9 kB; 20.3 kB with folding | MIT | Aho–Corasick, grapheme offsets, whole words, case folding in `/text` |
| mark.js | 8.11.1, Jan 2018 | 4,819,260 | 6.2 kB | MIT | highlights in a web page; needs a page |
| highlight-words-core | 2.0.0, 11 Oct 2026 | 2,027,322 | 1.1 kB | MIT | the chunks to highlight; merges overlaps |
| obscenity | 0.4.6, Jan 2026 | 978,694 | 16.3 kB | MIT | profanity filter, resists disguises |
| @stll/aho-corasick | 2.1.0, 19 Dec 2026 | 173,471 | native code, about 0.7 MB for one platform; 1.2 MB as WebAssembly | Apache-2.0 | Rust's aho-corasick in Node and Bun |
| @stll/fuzzy-search | 1.4.4, 19 Dec 2026 | 174,379 | native code, about 0.9 MB; 0.9 MB as WebAssembly | Apache-2.0 | many patterns within k edits (Myers, one pattern after another), patterns up to 64 |
| ahocorasick | 1.0.2, Nov 2018 | 77,695 | 0.8 kB | MIT | exact search |
| @monyone/aho-corasick | 1.5.11, Oct 2026 | 14,230 | 1.1 kB | MIT | exact search, streaming, changeable lists |
| approx-string-match | 2.0.3, Nov 2026 | 298,155 | 0.9 kB | MIT | one pattern within k edits |

Outside JavaScript, from their own documentation and not measured: pyahocorasick 2.3.1 (C, about 1.7 million downloads a week; its "approximate" search is wildcards, not edits), FlashText 2.7 (Python, 2018, whole keywords only, about 600,000 a week), Rust's aho-corasick 1.1.5 (the engine inside @stll/aho-corasick, with leftmost-longest and ASCII-only case folding).

Is it true that nobody on npm searches long lists with typos? **No.** @stll/fuzzy-search takes a list of patterns, each with its own distance, and gives offsets. It compares each pattern with the whole text in turn, so its time grows with the list; no package found uses an index over the pieces of the terms.

## Data

Downloaded by `compare/data.sh` into `compare/data/`, which is not committed.

| Data | Used for | Licence |
|---|---|---|
| Project Gutenberg books 1342, 2600, 1184, 98 | English text, about 7 MB | public domain in the United States |
| GeoNames cities500 and countryInfo | 238,000 place names | CC BY 4.0 |
| Wikidata: characters of the four books; Japanese city names | 444 character names; 5,870 Japanese names | CC0 1.0 |
| Aozora Bunko, 吾輩は猫である | Japanese text | public domain |
| Kubernetes website: glossary and concept pages | 163 terms in their documentation | CC BY 4.0 |
| Wikipedia, Lists of common misspellings | 4,052 misspellings that people have made | CC BY-SA 4.0 (read by the script, not redistributed) |

## Method

One Aho–Corasick machine (Aho and Corasick 1975) over folded code units, its nodes numbered level by level and its first levels kept as full rows. The text is folded while it is scanned, so offsets are always the text's own. For edits, each term is cut into one more piece than its edits (as in Wu and Manber 1994 and Pass-Join, Li and others 2011), the pieces go into a second machine, and each hit is checked with a banded edit table that counts a swap of neighbours as one. A swap across a cut is covered by pieces with the letter swapped. `test/slow.ts` compares every stretch of a text with every term, and `test/random.test.ts` holds the library to it on 12,000 random inputs.

The other papers named for this trial (Commentz-Walter 1979, Muth and Manber 1996, Navarro 1997 and 2001) were not used by this version; they are where faster search with errors would start.

## Results

The computer was very busy (load 25 to 35 on 20 cores), so **every time is provisional**. Packages took turns in one process and the best round counts.

### Right results, exact

34 cases in `compare/cases.mjs`. A package is used the way its documentation gives; an option it lacks is left out. `node compare/behaviour.mjs --why` shows every wrong answer. The cases were written by us, for what a caller would want.

| Package | All | Words | Case | Accents | Offsets | Overlap | Phrases | Plurals | Japanese | Typos |
|---|---|---|---|---|---|---|---|---|---|---|
| korasiku | **34/34** | 5/5 | 3/3 | 3/3 | 5/5 | 4/4 | 3/3 | 1/1 | 5/5 | 3/3 |
| @stll/fuzzy-search | 23/34 | 5/5 | 2/3 | 2/3 | 4/5 | 3/4 | 0/3 | 0/1 | 3/5 | 2/3 |
| modern-ahocorasick | 22/34 | 5/5 | 3/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 4/5 | 0/3 |
| @stll/aho-corasick | 21/34 | 5/5 | 2/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 3/5 | 0/3 |
| mark.js (in jsdom) | 18/34 | 5/5 | 2/3 | 1/3 | 5/5 | 1/4 | 2/3 | 0/1 | 0/5 | 0/3 |
| regex, Unicode word edges | 16/34 | 5/5 | 2/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 0/5 | 0/3 |
| @monyone/aho-corasick | 15/34 | 2/5 | 2/3 | 0/3 | 3/5 | 3/4 | 0/3 | 0/1 | 3/5 | 0/3 |
| highlight-words-core | 15/34 | 2/5 | 2/3 | 2/3 | 4/5 | 0/4 | 0/3 | 0/1 | 3/5 | 0/3 |
| ahocorasick | 12/34 | 2/5 | 2/3 | 0/3 | 3/5 | 1/4 | 0/3 | 0/1 | 2/5 | 0/3 |
| regex, plain `\b` | 12/34 | 2/5 | 1/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 1/5 | 0/3 |
| obscenity | 11/34 | 2/5 | 1/3 | 0/3 | 4/5 | 2/4 | 0/3 | 0/1 | 1/5 | 0/3 |

(Two "basic" cases make up the rest of each total.)

Offsets: `ahocorasick` and `@monyone/aho-corasick` have no option for capitals, so the caller lowers the text first; `İ` then becomes two units and every later offset is off by one each ([7, 10] given for [4, 7]). The others do not fold what would change the length, so their offsets stay true and they miss the match instead. Most also mark part of a family emoji, or find nothing there.

### Speed, exact (whole words, capitals the same)

Milliseconds to search about 700 kB of English (book) and 4 MB, lower is better. Terms are city names. A package without whole words got a filter written by us. `node compare/speed.mjs <terms>`.

| Terms | Text | korasiku | regex `\b` | regex, Unicode | @stll (native) | @monyone | modern-ahocorasick/fast | ahocorasick | obscenity |
|---|---|---|---|---|---|---|---|---|---|
| 10 | book | 7.2 | **1.8** | 5.3 | 2.3 | 20 | 115 | 18 | 62 |
| 10 | 4 MB | 42 | **11** | 32 | 14 | 120 | 675 | 106 | 434 |
| 1,000 | book | 8.6 | **5.4** | 9.0 | 7.3 | 21 | 130 | 35 | 422 |
| 1,000 | 4 MB | 49 | **31** | 52 | 43 | 118 | 749 | 210 | 2,667 |
| 10,000 | book | 10.4 | 11.5 | 36 | **8.3** | 21 | 140 | 45 | 4,291 |
| 10,000 | 4 MB | 61 | 72 | 206 | **49** | 125 | 813 | 266 | left out |
| 100,000 | book | 25 | 31 | 64 | **12** | 38 | not run | not run | not run |

One sentence, 1,000 terms: regex 0.0004 ms, @stll 0.0008, korasiku 0.0011. Preparing 1,000 / 10,000 / 100,000 terms: korasiku 1.9 / 16 / 235 ms, regex 0.3 / 2.7 / 153 ms, @stll 0.9 / 9 / 159 ms.

The results differ by a few matches in places: `\b` knows only ASCII letters, @stll folds only ASCII capitals, and modern-ahocorasick takes its word edges from `Intl.Segmenter`. korasiku's are the ones `test/slow.ts` holds it to.

**We do not beat the big regular expression.** It is faster for 10 and 1,000 terms, and about equal from 10,000. Against the careful Unicode one we are equal at 1,000 terms and 2.6 to 3.5 times faster above. Against the pure JavaScript Aho–Corasick packages we are 1.5 to 17 times faster; the native @stll is from a little slower (10,000 terms is its closest) to 3 times faster.

Japanese (5,870 city names in a novel of 320,000 characters, no word edges): @stll 4 ms, korasiku 24, regex 31, modern-ahocorasick 138, all with the same 192 matches.

### Speed, with typos (one edit from 5 characters, two from 9)

| Terms | Text | korasiku | @stll/fuzzy-search | approx-string-match, term by term |
|---|---|---|---|---|
| 10 | book | **27** | 144 | 58 |
| 1,000 | page (5 kB) | **1.1** | 100 | 45 |
| 1,000 | book | **110** | 13,669 | 6,218 |
| 10,000 | page | **7.4** | 1,013 | 447 |
| 10,000 | 100 kB | **156** | 23,136 | 9,300 |
| 10,000 | book | **1,427** | about 160,000, not run | about 65,000, not run |

From 1,000 terms korasiku is 40 to 60 times faster than the best other way, and 90 to 150 times faster than @stll/fuzzy-search. approx-string-match has neither whole words nor capitals, so it reports many more matches. korasiku's time still grows with the list, because short terms have pieces of two or three letters.

### Right and wrong matches with typos

Found, of misspelled terms of 5 characters or more, with one mistake (default `"auto"`):

| Misspellings | Cases | korasiku | @stll/fuzzy-search |
|---|---|---|---|
| Wikipedia's, made by people | 3,913 | 92.4% | 92.7% |
| Planted in character names | 2,855 | 98% | not run |
| Planted in the 1,000 largest cities | 2,867 | 99% | not run |
| Planted in the 10,000 largest cities | 2,845 | 97% | not run |

A planted mistake is one letter lost, added, changed or swapped, and a name keeps its capital. With two mistakes, terms of 9 characters or more are found 90% to 98% of the time, and shorter ones rarely, as the rule intends.

Share of all reported matches that are exact, on clean text (everything that needed an edit is counted as wrong, which is strict: some are spelling variants). Accents are ignored here. The capital columns are worked out from the matches without the rule; running the package itself (without plurals) gives 94% for the characters and 56% for the 1,000 cities.

| List, in real text | Terms | 1 from 5, 2 from 9 (no capital rule) | the same, capital kept | 1 from 8, never 2, capital kept |
|---|---|---|---|---|
| Characters, in their books | 444 | 86% | 94% | 97% |
| Kubernetes glossary, in its documentation | 163 | 91% | 99% | 99.6% |
| 2,919 ordinary words, in books | 2,919 | 88% | 88% | 98% |
| 1,000 largest cities, in books | 1,000 | 18% | 62% | 100% |
| 10,000 largest cities, in books | 10,000 | 14% | 50% | 98% |

@stll/fuzzy-search, same rule: characters 83% (korasiku 94%), 1,000 cities 16% (56%).

**The rule.** `"auto"` is none below 5 characters, one from 5, two from 9, with `keepCapitals` on. The capital rule removes up to nine in ten of the wrong matches and costs no recall on these cases. No rule tried passes both bars for every list: one edit from 8 characters, capital kept, is right 97% of the time or more, but finds only two thirds of real misspellings. For long lists of short names (places), the caller should raise the limit. `edits` stays 0 by default.

Two changes came out of these measurements. Choosing exact matches first hid a misspelled long name behind one correctly spelled word of it (names of 9 characters or more were found 29% of the time in the character list, and 98% after). The capital rule came from "quite" matching Quito.

### Size and memory

korasiku is 4.3 kB minified and gzipped (modern-ahocorasick with folding 20 kB, obscenity 16 kB, mark.js 6.2 kB, @monyone 1.1 kB).

JavaScript heap kept by a prepared list, in MB, one process each. Native packages keep their memory outside the heap, and the process size was too unsteady on this computer to compare.

| Terms | korasiku | korasiku with typos | regex, Unicode | modern-ahocorasick | @monyone | obscenity |
|---|---|---|---|---|---|---|
| 1,000 | 1.9 | 5.2 | 0.2 | 0.4 | 0.4 | 0.6 |
| 10,000 | 4.9 | 18 | 1.8 | 2.4 | 3.3 | 5.3 |
| 100,000 | 26 | 116 | 33 | 22 | 26 | 54 |

## Against the bars set at the start

| Measure | Bar | Result |
|---|---|---|
| Right results, exact | all, and every rival misses some | **met**: 34/34, best other 23/34 |
| Speed, exact | 3 times the big regex | **not met**: 0.6 to 1.2 times as fast as the plain one (and @stll is twice as fast as we are at 100,000 terms) |
| Typos, right and wrong | 85% found, 90% right | **met for names of characters and a glossary**, not for long lists of places (50% to 62% right) or ordinary words (88%) |
| Typos, speed | 10 times | **met**: 40 to 60 times the best other way from 1,000 terms |
| Size | 8 kB | **met**: 4.3 kB |

## Verdict

**Build it, for what a regular expression cannot do:** misspelled terms in long lists, and matching that is right about capitals, accents, line breaks, Japanese and offsets. Do **not** present it as a faster exact search; for plain ASCII terms the built-in regular expression is as fast or faster.

### What is weak or untested

- All times are from a very busy computer. The 10,000 and 100,000 typo and exact runs were short, with few rounds. The 10 to 10,000 exact times were taken before a last change to how kana and ideographs are read.
- The behaviour cases are ours. No browser was measured, nor Bun; mark.js only in jsdom and not timed; highlight-words-core not timed (it has no whole words).
- No typos in Japanese were measured, and edits count UTF-16 units.
- Planted mistakes are random letters, not keyboard slips. The wrong-match share counts spelling variants as wrong.
- Moderation against disguises (leet, repeated letters) is not attempted; obscenity does that.

### A mistake found after the trial

With edits, a misspelled word before a punctuation mark is reported with the mark: `termFinder(["Elizabeth"], { edits: "auto" }).find("Elisabeth.")` gives `Elisabeth.` with 2 edits, and should give `Elisabeth` with 1. An exact match is right (`Elizabeth.` gives `Elizabeth`). Fix it first if the package is built, with a test for every punctuation mark, and measure the misspelled cases again.

### Next steps

1. Fewer wrong matches: let the caller give ordinary words that are never a misspelling, and measure it on the city lists.
2. Faster typos with whole words: look up each word's pieces at its start, not anywhere in the text; this is where Muth and Manber (1996) and Navarro's work would be read in full.
3. A browser benchmark on an idle computer, then decide whether a WebAssembly scan is worth it for exact search.

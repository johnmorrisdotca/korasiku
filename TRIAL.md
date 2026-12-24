# Trial: corassic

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
| corassic | **34/34** | 5/5 | 3/3 | 3/3 | 5/5 | 4/4 | 3/3 | 1/1 | 5/5 | 3/3 |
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

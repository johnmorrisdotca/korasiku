---
title: "How it compares"
section: explanation
order: 9
description: "Right results, speed, typing mistakes, size and memory compared with other packages."
---

The packages were each used the fastest way their own documentation gives. Every result was checked, and the measures where another package wins are kept. ★ marks the best figure in a column, ▾ a figure of korasiku's that another package beats. `pnpm bench` measures everything again.

The versions compared: modern-ahocorasick 3.3.0, mark.js 8.11.1, highlight-words-core 2.0.0, obscenity 0.4.6, @stll/aho-corasick 2.1.0, @stll/fuzzy-search 1.4.4, ahocorasick 1.0.2, @monyone/aho-corasick 1.5.11 and approx-string-match 2.0.3.

The data: four books from Project Gutenberg (public domain in the United States), names of places from GeoNames (CC BY 4.0), characters and Japanese city names from Wikidata (CC0), a novel from Aozora Bunko (public domain), the Kubernetes glossary and concept pages (CC BY 4.0) and Wikipedia's list of common misspellings (CC BY-SA 4.0, read by the script and not redistributed).

## Every package at a glance

<!-- bench:summary -->

Right: cases of 34 that give what a caller would want. Exact search: milliseconds to search 700 kB of English for 1,000 and 10,000 names of places, lower is better, each package in its fastest way. Typos: the same for 1,000 names on a page of 5 kB, with mistakes allowed; — means the package cannot, or it failed or was too slow. Size: its search, minified and gzipped; native packages are far larger and are marked —. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | Right, of 34 | Exact, 1,000 terms, ms | Exact, 10,000 terms, ms | Typos, 1,000 terms, ms | Size |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 34 ★ | 8.2 ▾ | 10.4 ▾ | 0.646 ★ | 5.8 kB ▾ |
| one big regular expression, \b | 12 | 5.1 ★ | 11.0 | — | 0 kB ★ |
| one big regular expression, Unicode | 16 | 8.6 | 35.1 | — | 0 kB ★ |
| modern-ahocorasick | 22 | 122 | 128 | — | 20.5 kB |
| @stll/aho-corasick | 21 | 7.1 | 8.1 ★ | — | — |
| @stll/fuzzy-search | 23 | — | — | 97.9 | — |
| @monyone/aho-corasick | 15 | 19.1 | 21.4 | — | 1.5 kB |
| ahocorasick | 12 | 32.5 | 43.3 | — | 0.8 kB |
| highlight-words-core | 15 | 331 | 4,320 | — | 1.1 kB |
| obscenity | 11 | 390 | 4,210 | — | 16.5 kB |
| mark.js | 18 | — | — | — | 6.3 kB |

<!-- /bench:summary -->

## Where others are better

<!-- bench:ahead -->

Every measure in which another package does better than korasiku, taken from the results by the script that makes the tables: the best such package, and how many are ahead.

| Measure | Best other package | Its figure | korasiku | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Exact search: 10 terms | one big regular expression, \b | 1.8 | 7.3 | 4 |
| Exact search: 1,000 terms | one big regular expression, \b | 5.1 | 8.2 | 2 |
| Exact search: 10,000 terms | @stll/aho-corasick | 8.1 | 10.4 | 1 |
| Making a list ready: 10 terms | one big regular expression, Unicode | 0.0027 | 0.077 | 7 |
| Making a list ready: 1,000 terms | highlight-words-core + word filter | 0.243 | 2.3 | 8 |
| Making a list ready: 10,000 terms | one big regular expression, Unicode | 2.5 | 24.8 | 7 |
| With typos, against @stll/fuzzy-search: Found | @stll/fuzzy-search | 82.7 | 82.5 | 1 |
| Size in a browser: Gzipped | ahocorasick | 0.8 kB | 5.8 kB | 4 |
| Memory a list keeps: 1,000 terms | one big regular expression, Unicode | 0.2 | 1.9 | 4 |
| Memory a list keeps: 10,000 terms | one big regular expression, Unicode | 1.8 | 4.1 | 3 |
| Japanese: ms | @stll/aho-corasick | 4.3 | 25.6 | 1 |

<!-- /bench:ahead -->

## Right results

<!-- bench:behaviour -->

Cases right in each group. Each package is used the way its documentation gives, and an option it lacks is left out. The cases were written for this package, from what a caller would want.

| Package | Whole words | Capitals | Accents | Offsets | Overlaps | Phrases | Plurals | Japanese | Typos | All |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| **korasiku** | 5/5 | 3/3 | 3/3 | 5/5 | 4/4 | 3/3 | 1/1 | 5/5 | 3/3 | 34 ★ |
| one big regular expression, \b | 2/5 | 1/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 1/5 | 0/3 | 12 |
| one big regular expression, Unicode | 5/5 | 2/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 0/5 | 0/3 | 16 |
| modern-ahocorasick | 5/5 | 3/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 4/5 | 0/3 | 22 |
| @stll/aho-corasick | 5/5 | 2/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 3/5 | 0/3 | 21 |
| @stll/fuzzy-search | 5/5 | 2/3 | 2/3 | 4/5 | 3/4 | 0/3 | 0/1 | 3/5 | 2/3 | 23 |
| @monyone/aho-corasick | 2/5 | 2/3 | 0/3 | 3/5 | 3/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| ahocorasick | 2/5 | 2/3 | 0/3 | 3/5 | 1/4 | 0/3 | 0/1 | 2/5 | 0/3 | 12 |
| highlight-words-core | 2/5 | 2/3 | 2/3 | 4/5 | 0/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| obscenity | 2/5 | 1/3 | 0/3 | 4/5 | 2/4 | 0/3 | 0/1 | 1/5 | 0/3 | 11 |
| mark.js | 5/5 | 2/3 | 1/3 | 5/5 | 1/4 | 2/3 | 0/1 | 0/5 | 0/3 | 18 |

<!-- /bench:behaviour -->

## Exact search

<!-- bench:speed -->

Milliseconds to search 700 kB of English for names of places, whole words, capitals the same. Lower is better. — means the package was left out as too slow, or failed. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | 10 terms | 1,000 terms | 10,000 terms |
| --- | ---: | ---: | ---: |
| **korasiku** | 7.3 ▾ | 8.2 ▾ | 10.4 ▾ |
| one big regular expression, \b | 1.8 ★ | 5.1 ★ | 11.0 |
| one big regular expression, Unicode | 5.2 | 8.6 | 35.1 |
| modern-ahocorasick (/text) | 339 | 345 | 366 |
| modern-ahocorasick, lowered | 113 | 126 | 135 |
| modern-ahocorasick/fast, lowered | 114 | 122 | 128 |
| @stll/aho-corasick | 2.3 | 7.1 | 8.1 ★ |
| @monyone/aho-corasick + word filter | 20.9 | 19.1 | 21.4 |
| ahocorasick + word filter | 18.0 | 32.5 | 43.3 |
| highlight-words-core + word filter | 3.4 | 331 | 4,320 |
| obscenity | 58.8 | 390 | 4,210 |

<!-- /bench:speed -->

<!-- bench:prepare -->

Milliseconds to build from a list, the best of a few. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | 10 terms | 1,000 terms | 10,000 terms |
| --- | ---: | ---: | ---: |
| **korasiku** | 0.077 ▾ | 2.3 ▾ | 24.8 ▾ |
| one big regular expression, \b | 0.0033 | 0.256 | 3.1 |
| one big regular expression, Unicode | 0.0027 ★ | 0.256 | 2.5 ★ |
| modern-ahocorasick (/text) | 0.156 | 5.7 | 59.8 |
| modern-ahocorasick, lowered | 0.070 | 1.7 | 19.0 |
| modern-ahocorasick/fast, lowered | 0.100 | 2.3 | 25.7 |
| @stll/aho-corasick | 0.027 | 0.951 | 10.1 |
| @monyone/aho-corasick + word filter | 0.098 | 3.1 | 31.9 |
| ahocorasick + word filter | 0.021 | 1.9 | 23.8 |
| highlight-words-core + word filter | 0.0072 | 0.243 ★ | 4.7 |
| obscenity | 0.041 | 1.2 | 18.3 |

<!-- /bench:prepare -->

## Typing mistakes

<!-- bench:typo-speed -->

Milliseconds, lower is better. Every package is given the same rule: one edit from 7 characters, two from 10. approx-string-match has neither whole words nor capitals, so it does a simpler job and reports more matches. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | 10 terms, 700 kB | 1,000 terms, 5 kB | 1,000 terms, 700 kB | 10,000 terms, 5 kB | 10,000 terms, 100 kB |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 29.1 ★ | 0.646 ★ | 47.3 ★ | 3.1 ★ | 42.2 ★ |
| @stll/fuzzy-search | 140 | 97.9 | 13,303 | 981 | 18,410 |
| approx-string-match, term by term | 56.0 | 41.2 | 5,806 | 415 | 8,397 |

<!-- /bench:typo-speed -->

<!-- bench:typo-quality -->

Both given the rule of "auto". Found: percent of real misspellings of words of 5 characters or more. The other columns: percent of matches on clean text that are exact.

| Package | Found | Right: characters | Right: 1,000 places |
| --- | ---: | ---: | ---: |
| **korasiku** | 82.5 ▾ | 96.2 ★ | 88.5 ★ |
| @stll/fuzzy-search | 82.7 ★ | 93.9 | 66.9 |

<!-- /bench:typo-quality -->

<!-- bench:found -->

Percent of misspelled terms of 5 characters or more that are found, by the rule for how many edits a term may have. Real: 3,913 misspellings that people have made (Wikipedia's list). Planted: one letter lost, added, changed or swapped in a name.

| Package | Real | Planted: characters | Planted: 1,000 places | Planted: 10,000 places |
| --- | ---: | ---: | ---: | ---: |
| "auto": 1 from 7, 2 from 10 | 82.5 | 77.9 | 67.0 | 72.2 |
| 1 from 5, 2 from 9 | 92.4 ★ | 98.0 ★ | 98.7 ★ | 97.4 ★ |
| 1 from 8, never 2 | 66.3 | 67.6 | 47.6 | 55.1 |

<!-- /bench:found -->

<!-- bench:right -->

Percent of all matches on clean text that are exact. Every match that needed an edit is counted as wrong, which is strict: some are other spellings of the term.

| Package | 444 character names | Glossary of 163 terms | 2,919 ordinary words | 1,000 places | 10,000 places |
| --- | ---: | ---: | ---: | ---: | ---: |
| "auto": 1 from 7, 2 from 10 | 96.6 | 99.2 | 95.5 | 98.1 | 96.2 |
| 1 from 5, 2 from 9 | 94.1 | 98.6 | 87.7 | 61.9 | 50.3 |
| 1 from 8, never 2 | 96.7 ★ | 99.6 ★ | 98.5 ★ | 100.0 ★ | 98.3 ★ |

<!-- /bench:right -->

## Japanese

<!-- bench:japanese -->

Names of 5,870 Japanese cities in a novel of 321,950 characters, without word edges. Milliseconds, lower is better; all should find the same matches. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | ms | Matches |
| --- | ---: | ---: |
| **korasiku** | 25.6 ▾ | 192 |
| one big regular expression | 31.4 | 192 |
| modern-ahocorasick (/text) | 144 | 192 |
| @stll/aho-corasick | 4.3 ★ | 192 |

<!-- /bench:japanese -->

## Size and memory

<!-- bench:size -->

Each package's search, bundled, minified and gzipped. The built-in regular expression adds nothing. @stll/aho-corasick and @stll/fuzzy-search are native code (or WebAssembly) of about 1 MB and are not in the table.

| Package | Gzipped |
| --- | ---: |
| **korasiku** | 5.8 kB ▾ |
| modern-ahocorasick | 9.9 kB |
| modern-ahocorasick (/text) | 20.5 kB |
| mark.js | 6.3 kB |
| highlight-words-core | 1.1 kB |
| obscenity | 16.5 kB |
| ahocorasick | 0.8 kB ★ |
| @monyone/aho-corasick | 1.5 kB |
| approx-string-match | 0.9 kB |

<!-- /bench:size -->

<!-- bench:memory -->

JavaScript heap kept by a prepared list, in MB, one process each; lower is better. Native packages keep their memory outside the heap, so their figures are not comparable and are left out. Measured 2026-12-25 with Node 26.15.1 on a computer with 20 cores. The computer was busy with other work (load 15.3), so every time and memory figure is provisional.

| Package | 1,000 terms | 10,000 terms | 100,000 terms |
| --- | ---: | ---: | ---: |
| **korasiku** | 1.9 ▾ | 4.1 ▾ | 18.3 ★ |
| one big regular expression, Unicode | 0.2 ★ | 1.8 ★ | 32.9 |
| modern-ahocorasick | 0.4 | 2.4 | 22.3 |
| @monyone/aho-corasick | 0.4 | 3.3 | 26.2 |
| obscenity | 0.6 | 5.3 | 54.3 |
| **korasiku, with typos** | 4.8 ▾ | 17.4 ▾ | 118.2 ▾ |

<!-- /bench:memory -->

## What the comparison cannot show

The cases of right results were written by us. No browser and no Bun was measured, and mark.js runs in jsdom, not a real page. Planted mistakes are random letters, not keyboard slips. Typing mistakes in Japanese were not measured. Moderation against disguises (leet, repeated letters) is not attempted; obscenity does that.

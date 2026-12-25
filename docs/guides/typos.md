---
title: "Typing mistakes"
section: how-to
order: 4
description: "Find misspelled terms, and choose how many mistakes a term may have."
---

Mistakes are off unless you ask. `edits: "auto"` allows none below 7 characters, one from 7 and two from 10. A mistake is a character added, removed or replaced, or two neighbours swapped.

Accents, the voicing marks of kana and the vowel and end of a Korean syllable do not add to a term's length. In the count of mistakes each still counts by itself (with `ignoreAccents: true`, a difference in accents is not a mistake), so ル typed as ズ (ス with a voicing mark) is two.

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const found = findTerms("Elisabeth met Mr. Fitzwiliam.", ["Elizabeth", "Fitzwilliam"], { edits: "auto" });
console.log(found.map((match) => `${match.term}: ${match.edits}`));
//> [ 'Elizabeth: 1', 'Fitzwilliam: 1' ]
```

## Why "auto" starts at 7 characters

A short word is one mistake from many other words. With one mistake from 5 characters, only <!--f:right.from5.low-->50<!--/f-->% of the matches in the weakest of our lists (10,000 names of places) were right. With `"auto"`, every list is at <!--f:right.auto.low-->95<!--/f-->% or more, and fewer misspellings are found. The tables:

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

## Choose your own limit

`edits` can be a number, or a function of the term. For a short list of names, one mistake from 5 characters finds more:

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const names = (term) => (term.length >= 5 ? 1 : 0);
console.log(findTerms("Mr. Darcey bowed.", ["Darcy"], { edits: names }).map((match) => match.term));
//> [ 'Darcy' ]
console.log(findTerms("Mr. Darcey bowed.", ["Darcy"], { edits: "auto" }).length);
//> 0
```

A number is never taken as half the term or more.

## Capitals

A term that starts with a capital letter does not match, with mistakes, a word that starts with a small letter, so "quite" is not a misspelling of "Quito". Set `keepCapitals: false` to allow it, for text written all in small letters.

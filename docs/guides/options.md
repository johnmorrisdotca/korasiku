---
title: "Settings"
section: how-to
order: 3
description: "Whole words, capitals, accents, plurals and overlapping terms."
---

The settings are the second argument of `termFinder`, and the third of `findTerms`.

| Setting | Default | What it does |
| --- | --- | --- |
| `wholeWords` | `true` | Only whole words. Japanese, Chinese and Thai need no spaces around a match, and a katakana term is not found inside a longer katakana word. |
| `ignoreCase` | `true` | Capital and small letters are the same, and so are `ß` and `ss`. |
| `ignoreAccents` | `false` | `Zurich` finds `Zürich`. |
| `plurals` | `false` | Also the term with `s`, `es` or `ies` (English). |
| `overlap` | `"longest"` | Matches that do not overlap, or `"all"`. |
| `edits` | `0` | [Typing mistakes](typos.md) allowed. |
| `keepCapitals` | `true` | With mistakes allowed, a term that starts with a capital does not match a word that starts with a small letter. |

Any run of spaces or line breaks matches a space in a term, curly apostrophes match straight ones, and half-width and full-width forms match each other.

## Overlapping terms

With `"longest"`, the longer of two terms wins. With `"all"`, both are given.

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const terms = ["New York", "York City"];
console.log(findTerms("New York City", terms).map((match) => match.term));
//> [ 'New York' ]
console.log(findTerms("New York City", terms, { overlap: "all" }).map((match) => match.term));
//> [ 'New York', 'York City' ]
```

## Accents and plurals

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

console.log(findTerms("Zürich's trams", ["Zurich", "tram"], { ignoreAccents: true, plurals: true }).length);
//> 2
```

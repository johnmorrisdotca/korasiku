---
title: "Overview"
section: tutorial
order: 1
description: "What the package does, a first example, and where to read next."
---

Korasiku コラシック finds every place where any of thousands of names or terms appears in a text, also when a term is misspelled. Use it to highlight, link, tag or check text: names in an article, glossary words in documentation, words a site does not allow. It has no dependencies and sends no text anywhere.

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const found = findTerms("Die Straße nach New\nYork", ["strasse", "new york"]);
console.log(found.map(({ term, start, end }) => `${term} ${start}-${end}`).join(", "));
//> strasse 4-10, new york 16-24
```

## Key features

- **Offsets into your text.** `text.slice(start, end)` is the match, whatever the folding did.
- **Capitals, accents, line breaks and Japanese** are handled: see [settings](options.md).
- **Whole words**, also beside punctuation, and no spaces needed in Japanese, Chinese or Thai.
- **Misspelled terms**, when asked for: see [typing mistakes](typos.md).
- **Highlight, replace or cut into parts** with one call.

## Read next

- [Getting started](getting-started.md)
- [Coming from mark.js, highlight-words-core or a big regular expression](from-other-packages.md)
- [The comparison](comparison.md), with [where other packages are better](comparison.md#where-others-are-better)
- [Notes and limits](notes-and-limits.md)

## More text processing packages

Each one does a different job.

- [Kirimoji](https://johnmorrisdotca.github.io/kirimoji/): splits Japanese text into words, with readings and furigana.
- [Ludishtein](https://johnmorrisdotca.github.io/ludishtein/): finds the closest word in a long list, and how similar two strings are.

---
title: "Coming from another package"
section: how-to
order: 7
description: "mark.js, highlight-words-core and one big regular expression, side by side with Korasiku."
---

## One big regular expression

```js
const terms = ["cat", "New York"];
const pattern = new RegExp(`\\b(?:${terms.join("|")})\\b`, "gi");
console.log("a cat in new york".match(pattern));
//> [ 'cat', 'new york' ]
```

With Korasiku nothing needs escaping, terms with accents or in Japanese work, and a line break matches a space. Each match says which term it was.

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

console.log(findTerms("a cat in new\nyork", ["cat", "New York"]).map((match) => match.term));
//> [ 'cat', 'New York' ]
```

For a few plain ASCII words, a regular expression is faster: see the [comparison](comparison.md).

## highlight-words-core

`findAll({ searchWords, textToHighlight })` gives chunks with `start`, `end` and `highlight`. `parts` gives the same cut, and each part says which terms are in it.

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const chunks = termFinder(["cat"], { wholeWords: false, overlap: "all" })
  .parts("concatenate")
  .map(({ start, end, matches }) => ({ start, end, highlight: matches.length > 0 }));
console.log(chunks);
//> [
//>   { start: 0, end: 3, highlight: false },
//>   { start: 3, end: 6, highlight: true },
//>   { start: 6, end: 11, highlight: false }
//> ]
```

`autoEscape` is not needed. `findAll` matches inside words unless told otherwise; Korasiku's default is whole words.

## mark.js

mark.js marks nodes of a page that is already drawn. Korasiku works on the string, so give it the text before it is drawn:

```js no-run
element.innerHTML = termFinder(words).highlight(element.textContent);
```

That replaces the element's content, so use it on elements that hold only text. `accuracy: "exactly"` is `wholeWords`, `diacritics` is `ignoreAccents`, `caseSensitive` is `ignoreCase: false`, `className` is `highlight(text, { className })`. mark.js can leave out chosen elements and mark across elements; Korasiku cannot.

---
title: "Getting started"
section: tutorial
order: 2
description: "Install it, make a finder from a list, and find, highlight and replace."
---

```sh
npm install @johnmorrisdotca/korasiku
```

## Make a finder

A finder is made once from a list, and then searches as many texts as you like. For one text, `findTerms(text, terms)` does both.

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["Elizabeth", "Darcy", "New York"]);
const text = "Elizabeth wrote to Darcy from new york.";

for (const match of finder.find(text)) {
  console.log(match.term, match.start, match.end, text.slice(match.start, match.end));
}
//> Elizabeth 0 9 Elizabeth
//> Darcy 19 24 Darcy
//> New York 30 38 new york
```

Each match has `term` (as in your list), `index` (its place in the list), `start`, `end` and `edits` (0 is exact).

## Highlight

`highlight` returns the whole text as escaped HTML, with `<mark>` around each match.

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["cat"]);
console.log(finder.highlight("<b>cat</b>"));
//> &lt;b&gt;<mark>cat</mark>&lt;/b&gt;
console.log(finder.highlight("a cat", { tag: "a", attributes: (match) => ({ href: `#${match.term}` }) }));
//> a <a href="#cat">cat</a>
```

To draw the marks in a framework, use `parts`: it cuts the text into matches and the text between them.

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

for (const part of termFinder(["cat"]).parts("a cat sat")) console.log(JSON.stringify(part.text), part.matches.length);
//> "a " 0
//> "cat" 1
//> " sat" 0
```

## Replace

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["NYC", "LA"]);
console.log(finder.replace("from nyc to la", (match) => match.term));
//> from NYC to LA
```

## TypeScript

The types come with the package.

```ts
import { type FindOptions, type TermMatch, termFinder } from "@johnmorrisdotca/korasiku";

const options: FindOptions = { edits: "auto", plurals: true };
const matches: TermMatch[] = termFinder(["Service"], options).find("Two services.");
```

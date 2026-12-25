---
title: "In a web page"
section: how-to
order: 6
description: "A script tag from a CDN, a bundler, a list of highlights in any framework, and long work in a worker."
---

## A script tag

The package is an ES module, so a page needs no build step.

```html
<p id="out"></p>
<script type="module">
  import { termFinder } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/korasiku@0.1.0/dist/index.js";

  const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
  document.querySelector("#out").innerHTML = finder.highlight("Elisabeth bowed to Darcy.");
</script>
```

`highlight` escapes the text, so it is safe to set as `innerHTML`.

## A bundler

Vite, webpack and esbuild need no setting.

```js no-run
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["cat"]);
document.querySelector("#out").innerHTML = finder.highlight("a cat");
```

## Frameworks

`parts` returns plain objects, so React, Vue, Svelte and Angular draw it with their own loops. In React:

```js no-run
const marked = finder.parts(text).map((part) => (part.matches.length ? <mark key={part.start}>{part.text}</mark> : part.text));
```

## Highlighting a page that is already drawn

The package works on strings. To mark an existing page, search the text of each text node and wrap the matches yourself. A term split across two elements is not found that way.

## Long lists

Preparing 10,000 terms takes some tens of milliseconds, and 100,000 terms a few hundred, more with mistakes allowed. Do it once, or in a worker.

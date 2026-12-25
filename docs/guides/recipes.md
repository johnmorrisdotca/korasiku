---
title: "With Kirimoji and Ludishtein"
section: how-to
order: 8
description: "Keep Japanese matches on word borders with Kirimoji, and suggest spellings with Ludishtein."
---

## Japanese words with Kirimoji

Japanese has no spaces, so Korasiku finds a term wherever its characters are: 京都 is also in 東京都. [Kirimoji](https://johnmorrisdotca.github.io/kirimoji/) splits the text into words. Keep the matches that begin and end where words do.

```js
import { openModel, split } from "@johnmorrisdotca/kirimoji";
import data from "@johnmorrisdotca/kirimoji/models/m";
import { findTerms } from "@johnmorrisdotca/korasiku";

const model = await openModel(data);
const text = "東京都から京都へ行った。";
const words = split(model, text);
const starts = new Set(words.map((word) => word.start));
const ends = new Set(words.map((word) => word.end));

const all = findTerms(text, ["京都"]);
const onBorders = all.filter((match) => starts.has(match.start) && ends.has(match.end));
console.log(all.map((match) => match.start), onBorders.map((match) => match.start));
//> [ 1, 5 ] [ 5 ]
```

## Suggestions with Ludishtein

In a long list of short names, mistakes are unsafe to match by themselves. Find the exact names with Korasiku, and ask [Ludishtein](https://johnmorrisdotca.github.io/ludishtein/) for the closest name to each other capitalized word, to show as "did you mean?".

```js
import { closest } from "@johnmorrisdotca/ludishtein";
import { termFinder } from "@johnmorrisdotca/korasiku";

const places = ["Toronto", "Montreal", "Vancouver"];
const finder = termFinder(places);

for (const part of finder.parts("Fly from Torotno to Vancouver.")) {
  if (part.matches.length > 0) continue;
  for (const word of part.text.match(/\p{Lu}\p{Ll}{3,}/gu) ?? []) {
    const near = closest(word, places, 1, { swaps: true });
    if (near) console.log(`${word}: did you mean ${near.word}?`);
  }
}
//> Torotno: did you mean Toronto?
```

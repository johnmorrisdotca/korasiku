---
title: "KirimojiやLudishteinと組み合わせる"
section: how-to
order: 8
description: "Kirimojiで日本語の一致を単語の区切りに合わせ、Ludishteinで正しいつづりを提案します。"
---

## Kirimojiと日本語の単語

日本語には空白がないので、Korasikuは同じ文字の並びがあればどこでも一致します。「京都」は「東京都」の中にもあります。[Kirimoji（切り文字）](https://johnmorrisdotca.github.io/kirimoji/)は文章を単語に分けます。単語の区切りで始まり、区切りで終わる一致だけを残します。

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

## Ludishteinで候補を提案する

短い名前の長いリストでは、打ち間違いを自動で一致させるのは危険です。Korasikuで完全一致の名前を探し、残りの大文字で始まる単語については、[Ludishtein](https://johnmorrisdotca.github.io/ludishtein/)で最も近い名前を調べて、「もしかして」と表示します。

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

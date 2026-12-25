---
title: "はじめに"
section: tutorial
order: 2
description: "インストールし、リストから検索の準備をして、検索、強調表示、置き換えをします。"
---

```sh
npm install @johnmorrisdotca/korasiku
```

## 検索の準備

リストから検索の準備を一度すれば、何度でも文章を検索できます。文章が一つだけなら、`findTerms(text, terms)` で両方をまとめてできます。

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

一致した結果には、`term`（リストにある言葉）、`index`（リストの何番目か）、`start` と `end`（位置）、`edits`（打ち間違いの数。0は完全一致）があります。

## 強調表示

`highlight` は、文章全体をエスケープしたHTMLにして、一致した部分を `<mark>` で囲みます。

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["cat"]);
console.log(finder.highlight("<b>cat</b>"));
//> &lt;b&gt;<mark>cat</mark>&lt;/b&gt;
console.log(finder.highlight("a cat", { tag: "a", attributes: (match) => ({ href: `#${match.term}` }) }));
//> a <a href="#cat">cat</a>
```

フレームワークで強調表示を自分で描画する場合は、`parts` を使います。文章を、一致した部分とその間の部分に区切ります。

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

for (const part of termFinder(["cat"]).parts("a cat sat")) console.log(JSON.stringify(part.text), part.matches.length);
//> "a " 0
//> "cat" 1
//> " sat" 0
```

## 置き換え

```js
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["NYC", "LA"]);
console.log(finder.replace("from nyc to la", (match) => match.term));
//> from NYC to LA
```

## TypeScript

型定義はパッケージに含まれています。

```ts
import { type FindOptions, type TermMatch, termFinder } from "@johnmorrisdotca/korasiku";

const options: FindOptions = { edits: "auto", plurals: true };
const matches: TermMatch[] = termFinder(["Service"], options).find("Two services.");
```

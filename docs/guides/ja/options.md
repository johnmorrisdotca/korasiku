---
title: "設定"
section: how-to
order: 3
description: "単語単位、大文字・小文字、アクセント記号、複数形、重なる言葉の設定。"
---

設定は、`termFinder` の2番目、`findTerms` の3番目の引数です。

| 設定 | 初期値 | 内容 |
| --- | --- | --- |
| `wholeWords` | `true` | 単語単位で探します。日本語、中国語、タイ語では、前後に空白は要りません。カタカナの言葉は、より長いカタカナの単語の中では見つけません。 |
| `ignoreCase` | `true` | 大文字と小文字を区別しません。`ß` と `ss` も同じです。 |
| `ignoreAccents` | `false` | `Zurich` で `Zürich` が見つかります。 |
| `plurals` | `false` | 英語の複数形（`s`、`es`、`ies`）も探します。 |
| `overlap` | `"longest"` | 重ならないように長いほうを選びます。`"all"` はすべて返します。 |
| `edits` | `0` | 許す[打ち間違い](typos.md)の数です。 |
| `keepCapitals` | `true` | 打ち間違いを許すとき、大文字で始まる言葉は、小文字で始まる単語には一致しません。 |

連続する空白や改行は、言葉の中の空白1つに一致します。曲がったアポストロフィはまっすぐなアポストロフィに一致し、半角と全角も互いに一致します。

## 重なる言葉

`"longest"` では、二つの言葉のうち長いほうが選ばれます。`"all"` では両方返します。

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const terms = ["New York", "York City"];
console.log(findTerms("New York City", terms).map((match) => match.term));
//> [ 'New York' ]
console.log(findTerms("New York City", terms, { overlap: "all" }).map((match) => match.term));
//> [ 'New York', 'York City' ]
```

## アクセント記号と複数形

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

console.log(findTerms("Zürich's trams", ["Zurich", "tram"], { ignoreAccents: true, plurals: true }).length);
//> 2
```

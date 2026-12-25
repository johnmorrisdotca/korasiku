---
title: "ほかのパッケージからの移行"
section: how-to
order: 7
description: "mark.js、highlight-words-core、大きな正規表現を、Korasikuと並べて比べます。"
---

## 1つの大きな正規表現

```js
const terms = ["cat", "New York"];
const pattern = new RegExp(`\\b(?:${terms.join("|")})\\b`, "gi");
console.log("a cat in new york".match(pattern));
//> [ 'cat', 'new york' ]
```

Korasikuではエスケープが要りません。アクセント記号のある言葉や日本語も扱え、改行は空白に一致します。どの言葉に一致したかも分かります。

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

console.log(findTerms("a cat in new\nyork", ["cat", "New York"]).map((match) => match.term));
//> [ 'cat', 'New York' ]
```

少数の英数字の単語だけなら、正規表現のほうが速いです。[比較](comparison.md)を参照してください。

## highlight-words-core

`findAll({ searchWords, textToHighlight })` は、`start`、`end`、`highlight` を持つ、区切った部分を返します。`parts` も同じように区切り、どの言葉が含まれるかも分かります。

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

`autoEscape` は要りません。`findAll` は指定しないと単語の途中にも一致しますが、Korasikuの初期値は単語単位です。

## mark.js

mark.jsは、表示済みのページのノードに印を付けます。Korasikuは文字列を対象にするので、表示する前の文章を渡します。

```js no-run
element.innerHTML = termFinder(words).highlight(element.textContent);
```

この方法は要素の中身を置き換えるので、テキストだけを含む要素に使ってください。`accuracy: "exactly"` は `wholeWords`、`diacritics` は `ignoreAccents`、`caseSensitive` は `ignoreCase: false`、`className` は `highlight(text, { className })` に当たります。mark.jsは指定した要素を除いたり、要素をまたいで印を付けたりできますが、Korasikuにはできません。

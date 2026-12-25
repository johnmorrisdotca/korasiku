---
title: "概要"
section: tutorial
order: 1
description: "このパッケージでできること、最初の例、次に読むページ。"
---

Korasiku コラシックは、何千もの名前や用語が文章のどこに出てくるかを、打ち間違いも含めてまとめて見つけます。記事の中の人名、ドキュメントの中の用語、サイトで禁止している言葉などを、強調表示する、リンクを付ける、タグを付ける、確認するといった用途に使えます。ほかのパッケージは要りません。文章はどこにも送りません。

```js
import { findTerms } from "@johnmorrisdotca/korasiku";

const found = findTerms("Die Straße nach New\nYork", ["strasse", "new york"]);
console.log(found.map(({ term, start, end }) => `${term} ${start}-${end}`).join(", "));
//> strasse 4-10, new york 16-24
```

## 主な機能

- **元の文章の位置を返します。** 大文字・小文字などをそろえて比べても、`text.slice(start, end)` が一致した部分になります。
- **大文字・小文字、アクセント記号、改行、日本語**に対応します。[設定](options.md)を参照してください。
- **単語単位で検索します。** 句読点の横でも見つかります。日本語、中国語、タイ語では空白は要りません。
- **打ち間違えた言葉**も、指定すれば見つけます。[打ち間違い](typos.md)を参照してください。
- **強調表示、置き換え、分割**が一度の呼び出しでできます。

## 次に読む

- [はじめに](getting-started.md)
- [mark.js、highlight-words-core、大きな正規表現からの移行](from-other-packages.md)
- [比較](comparison.md)（[ほかのパッケージが上回る項目](comparison.md#ほかのパッケージが上回る項目)もあります）
- [注意点と制限](notes-and-limits.md)

## そのほかのテキスト処理パッケージ

それぞれ役割が違います。

- [Kirimoji（切り文字）](https://johnmorrisdotca.github.io/kirimoji/)：日本語の文章を単語に分け、読みとふりがなを調べます。
- [Ludishtein](https://johnmorrisdotca.github.io/ludishtein/)：長いリストから最も近い単語を探し、二つの文字列の近さを調べます。

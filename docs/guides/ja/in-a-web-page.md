---
title: "ウェブページで使う"
section: how-to
order: 6
description: "CDNのscriptタグ、バンドラー、各フレームワークでの表示、時間のかかる処理はワーカーで。"
---

## scriptタグ

パッケージはESモジュールなので、ビルドは要りません。

```html
<p id="out"></p>
<script type="module">
  import { termFinder } from "https://cdn.jsdelivr.net/npm/@johnmorrisdotca/korasiku@0.1.0/dist/index.js";

  const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
  document.querySelector("#out").innerHTML = finder.highlight("Elisabeth bowed to Darcy.");
</script>
```

`highlight` は文章をエスケープするので、そのまま `innerHTML` に入れても安全です。

## バンドラー

Vite、webpack、esbuildでは、設定は要りません。

```js no-run
import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["cat"]);
document.querySelector("#out").innerHTML = finder.highlight("a cat");
```

## フレームワーク

`parts` はただのオブジェクトを返すので、React、Vue、Svelte、Angularのそれぞれの繰り返しで表示できます。Reactの例です。

```js no-run
const marked = finder.parts(text).map((part) => (part.matches.length ? <mark key={part.start}>{part.text}</mark> : part.text));
```

## 表示済みのページを強調表示する

このパッケージは文字列を対象にします。すでにあるページに印を付けるには、テキストノードごとに検索して、自分で囲んでください。二つの要素にまたがる言葉は、この方法では見つかりません。

## 長いリスト

1万語の準備には数十ミリ秒、10万語には数百ミリ秒かかります。打ち間違いを許すとさらに長くなります。準備は一度だけにするか、ワーカーで行ってください。

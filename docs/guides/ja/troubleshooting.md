---
title: "困ったときは"
section: troubleshooting
order: 11
description: "表示されるエラーと、言葉が見つからない理由。"
---

## エラー

誤った呼び出しは、`korasiku:` で始まる `TypeError` になります。文字列でない言葉、0未満または数でない `edits`、`"longest"` と `"all"` 以外の `overlap`、HTMLを壊すタグ名や属性名が対象です。

## 言葉が見つからない

- より長い単語の中にある：`wholeWords` が有効です。
- アクセント記号が違う：`ignoreAccents` を指定します。
- 打ち間違えている：`edits` を指定します。`"auto"` は6文字以下では許しません。
- 最初の文字が小文字になっている：`keepCapitals: false` を指定します。
- より長い言葉か完全一致と重なっている：`overlap: "all"` を指定します。
- 大文字・小文字などをそろえると二つの言葉が同じになる（`Cat` と `cat`）：最初の言葉だけが返ります。

## 打ち間違いの一致が多すぎる

打ち間違いを許し始める文字数を増やしてください。`edits: (term) => (term.length >= 8 ? 1 : 0)`

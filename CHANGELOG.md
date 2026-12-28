# Changelog

## [Unreleased]

## [0.1.3] - 2026-12-28

- The demo and the docs site have the family's new header, tabs, buttons and footer, from Kazoku UI 2.1. / デモとドキュメントサイトのヘッダー、タブ、ボタン、フッターを、Kazoku UI 2.1 の新しいものにしました。

## [0.1.2] - 2026-12-27

- With whole words and accents ignored, a match with a typing mistake now ends at the same kind of word boundary as an exact match. A soft hyphen followed by a combining accent can keep the match inside a word. / 単語単位でアクセント記号を無視して検索するとき、打ち間違いを含む一致でも完全一致と同じように単語の末尾を判定するようにしました。ソフトハイフンの直後に結合アクセント記号があると、そこは単語の途中とみなされることがあります。

## [0.1.1] - 2026-12-26

- With `overlap: "all"`, an exact plural now rules out a match with a typing mistake that overlaps it for the same term, even when the singular also matches. / `overlap: "all"` で単数形と複数形の両方が一致したときも、複数形に重なる同じ語の打ち間違いは結果から除くようにしました。

## [0.1.0] - 2026-12-25

The first version. / 最初のバージョンです。

- Finds every place where any of many terms appears, with offsets into the text as given, with or without typing mistakes. / 多くの言葉が文章のどこに出てくるかを、元の文章内の位置とともに返します。打ち間違いを許すこともできます。
- `find`, `parts`, `replace` and `highlight`. / `find`、`parts`、`replace`、`highlight` を使えます。
- Settings for whole words, capitals, accents, English plurals and overlapping terms. / 単語単位、大文字・小文字、アクセント記号、英語の複数形、重なる言葉の設定があります。

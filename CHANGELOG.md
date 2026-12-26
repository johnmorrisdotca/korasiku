# Changelog

## [Unreleased]

## [0.1.1] - 2026-12-26

- With `overlap: "all"`, an exact plural now rules out a match with a typing mistake that overlaps it for the same term, even when the singular also matches. / `overlap: "all"` で単数形と複数形の両方が一致したときも、複数形に重なる同じ語の打ち間違いは結果から除くようにしました。

## [0.1.0] - 2026-12-25

The first version. / 最初のバージョンです。

- Finds every place where any of many terms appears, with offsets into the text as given, with or without typing mistakes. / 多くの言葉が文章のどこに出てくるかを、元の文章内の位置とともに返します。打ち間違いを許すこともできます。
- `find`, `parts`, `replace` and `highlight`. / `find`、`parts`、`replace`、`highlight` を使えます。
- Settings for whole words, capitals, accents, English plurals and overlapping terms. / 単語単位、大文字・小文字、アクセント記号、英語の複数形、重なる言葉の設定があります。

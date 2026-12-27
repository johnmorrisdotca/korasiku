# Korasiku コラシック — Python

Search a text for thousands of names or terms at once, with optional typing mistakes. The Python package uses the Rust finder and needs no other packages at run time.

文章の中から何千もの名前や用語をまとめて探します。打ち間違いも許容できます。Python版はRust版の検索器を使います。実行時にほかのパッケージは要りません。

## Install / インストール

```sh
pip install korasiku
```

Use CPython 3.10 or later. Where a wheel is available, pip installs it directly. Building from source requires Rust 1.85 or later.

CPython 3.10以降で使えます。wheelがある環境では、pipがそのままインストールします。ソースからビルドするにはRust 1.85以降が必要です。

## Quick start / すぐに試す

```python
from korasiku import build, find_once

finder = build(["Elizabeth", "Darcy"], edits="auto")
text = "Elisabeth bowed to Darcy."
for match in finder.find(text):
    print(text[match.start : match.end], match.term, match.edits)

assert finder.replace(text, lambda match, original: match.term) == "Elizabeth bowed to Darcy."
assert find_once("😀猫", ["猫"])[0].start == 1
```

Use `build(terms)` once for many texts or `find_once(text, terms)` for a single search. Each match gives the original `term`, its zero-based `index` in the list, `start`, `end` and the number of `edits`. Empty forms are skipped. When terms fold to the same form, the first spelling wins.

複数の文章を検索するときは `build(terms)` で一度だけ準備します。一度だけ検索するなら `find_once(text, terms)` を使います。一致した語の元の表記 `term`、一覧での位置 `index`（0から数えます）、開始位置 `start`、終了位置 `end`、編集回数 `edits` が返ります。比較用に変換した形が空になる語は飛ばします。同じ形になる語が複数ある場合は、最初の語を返します。

## Offsets / 位置の単位

`start` and `end` count Unicode code points in the original text. An emoji such as 😀 counts as one, and a combining accent counts separately from its letter.

`start` と `end` は元の文章のUnicodeコードポイントで数えます。😀のような絵文字は1文字、文字に続く結合アクセント記号は別の1文字です。

```python
text = "😀ｶﾞ cafe\u0301"
matches = find_once(text, ["ガ", "café"])
assert [text[m.start : m.end] for m in matches] == ["ｶﾞ", "cafe\u0301"]
```

## Options / 設定

The default search ignores case and requires word edges. Set `ignore_case=False` to distinguish case, `whole_words=False` to search inside words, `ignore_accents=True` to ignore accents or `plurals=True` to include English plurals. Japanese terms can match without surrounding spaces.

標準では大文字と小文字を区別せず、単語の区切りで一致するものを探します。`ignore_case=False` で大文字と小文字を区別し、`whole_words=False` で単語の途中も検索します。`ignore_accents=True` でアクセントを無視し、`plurals=True` で英語の複数形も探します。日本語の語は前後に空白がなくても一致します。

Set `edits` to a nonnegative number or a function of the term. The limit is rounded down and capped below half the term length. With `"auto"`, the limit is zero below seven characters, one from seven and two from ten, excluding spaces. By default, a capitalized term cannot match a lowercase start with edits. Set `keep_capitals=False` to allow it.

`edits` には0以上の数か、語を受け取って数を返す関数を指定します。小数点以下は切り捨て、上限は語の長さの半分未満です。`"auto"` では空白を除いて7文字未満なら0回、7文字からは1回、10文字からは2回です。標準では、大文字で始まる語は小文字で始まる箇所に打ち間違いとして一致しません。`keep_capitals=False` で許可できます。

```python
finder = build(["Darcy", "Bingley"], edits=lambda term: 1 if term == "Darcy" else 0)
assert [m.term for m in finder.find("Darcey and Bingly")] == ["Darcy"]
```

With `overlap="all"`, every exact match stays. A match with edits can overlap a different term. The default `"longest"` chooses non-overlapping matches.

`overlap="all"` では完全に一致した箇所をすべて返します。打ち間違いを含む一致は、別の語の一致と重なることがあります。標準の `"longest"` では重ならない一致を選びます。

## Parts, replacement and HTML / 分割、置換、HTML

`parts(text)` gives the whole text in stretches with `text`, `start`, `end` and `matches`. Overlapping matches share one stretch. `replace(text, by)` takes a string or a function of the match and the original spelling. It skips matches that start inside an earlier replacement. `highlight` escapes HTML and uses the first match in each stretch for extra attributes.

`parts(text)` は文章全体を区間に分け、各区間の `text`、`start`、`end`、`matches` を返します。重なる一致は同じ区間にまとまります。`replace(text, by)` には文字列か、一致と元の表記を受け取る関数を渡します。すでに置換した範囲内で始まる一致は飛ばします。`highlight` はHTMLをエスケープし、各区間の最初の一致を使って属性を追加します。

```python
finder = build(["New York", "York City"], overlap="all")
assert finder.replace("New York City", "NY") == "NY City"
assert finder.highlight(
    "<New York City>", tag="b", class_name="hit", attributes=lambda m: {"data-index": str(m.index)}
) == ('&lt;<b class="hit" data-index="0">New York City</b>&gt;')
```

## Errors / エラー

Wrong types raise `TypeError`. Invalid values such as negative edit limits and invalid HTML names raise `ValueError`. A string containing a lone surrogate raises `UnicodeEncodeError`. Exceptions from callbacks reach the caller unchanged.

型が違う場合は `TypeError`、編集回数が負の場合やHTMLの名前が無効な場合は `ValueError` が発生します。文字列に単独のサロゲートが含まれると `UnicodeEncodeError` が発生します。コールバックで発生した例外はそのまま呼び出し元に伝わります。

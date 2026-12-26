# Korasiku コラシック

[Demo](https://johnmorrisdotca.github.io/korasiku/) · [Documentation / ドキュメント](https://johnmorrisdotca.github.io/korasiku/docs/)

Find every place where any of thousands of names or terms appears in a text, also when a term is misspelled: for highlighting, linking, tagging and moderation. No other packages, and nothing is sent anywhere.

何千もの名前や用語が文章のどこに出てくるかを、打ち間違いも含めてまとめて見つけます。強調表示、リンク付け、タグ付け、不適切な言葉のチェックに使えます。ほかのパッケージは要りません。文章はどこにも送りません。

## How it compares / 比較

[Every measure](#every-measure--すべての項目) is below, with [the measures where another package is better](#where-others-are-better--ほかのパッケージが上回る項目).

[すべての項目](#every-measure--すべての項目)は下にあります。[ほかのパッケージが上回る項目](#where-others-are-better--ほかのパッケージが上回る項目)もご覧ください。

<!-- bench:summary -->

Right: cases of 34, written by us for this package, that give what a caller would want. Exact search: milliseconds to search 700 kB of English for 1,000 and 10,000 names of places, lower is better, each package in its fastest way. Typos: the same for 1,000 names on a page of 5 kB, with mistakes allowed; — means the package cannot, or it failed or was too slow. Size: its search, minified and gzipped; native packages are far larger and are marked —. Measured 2026-12-25 with Node 26.15.1 on an Apple M5 Max with 18 cores.

| Package | Right, of 34 | Exact, 1,000 terms, ms | Exact, 10,000 terms, ms | Typos, 1,000 terms, ms | Size |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 34 ★ | 5.1 ▾ | 6.1 ▾ | 0.443 ★ | 5.9 kB ▾ |
| one big regular expression, \b | 12 | 3.4 ★ | 6.8 | — | 0 kB ★ |
| one big regular expression, Unicode | 16 | 5.6 | 20.5 | — | 0 kB ★ |
| modern-ahocorasick | 22 | 73.4 | 74.0 | — | 20.3 kB |
| @stll/aho-corasick | 21 | 5.0 | 5.6 ★ | — | — |
| @stll/fuzzy-search | 23 | — | — | 59.4 | — |
| @monyone/aho-corasick | 15 | 11.4 | 12.1 | — | 1.5 kB |
| ahocorasick | 12 | 18.8 | 22.9 | — | 0.8 kB |
| highlight-words-core | 15 | 238 | 3,051 | — | 1.1 kB |
| obscenity | 11 | 275 | 2,997 | — | 16.3 kB |
| mark.js | 18 | — | — | — | 6.2 kB |

<!-- /bench:summary -->

<!-- bench:summary:ja -->

「正しい件数」は、このパッケージ用に私たちが作った34件のテストのうち、利用者が期待するとおりの結果になった件数です。「完全一致の検索」は、700 kBの英文から1,000件と10,000件の地名を探すのにかかる時間（ミリ秒）で、小さいほど良い値です。どのパッケージも、いちばん速くなる使い方で測っています。「打ち間違い」は、1,000件の地名を、打ち間違いを許して5 kBのページから探す時間です。—は、その機能がないか、失敗したか、遅すぎて測定をやめたことを示します。「サイズ」は検索部分をミニファイしてgzip圧縮した大きさです。ネイティブコードのパッケージはずっと大きいので—としています。2026-12-25に、Node 26.15.1を使い、Apple M5 Max（18コア）のコンピューターで測りました。

| パッケージ | 正しい件数（34件中） | 完全一致 1,000語（ミリ秒） | 完全一致 10,000語（ミリ秒） | 打ち間違い 1,000語（ミリ秒） | サイズ |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 34 ★ | 5.1 ▾ | 6.1 ▾ | 0.443 ★ | 5.9 kB ▾ |
| 1つの大きな正規表現（\b） | 12 | 3.4 ★ | 6.8 | — | 0 kB ★ |
| 1つの大きな正規表現（Unicode） | 16 | 5.6 | 20.5 | — | 0 kB ★ |
| modern-ahocorasick | 22 | 73.4 | 74.0 | — | 20.3 kB |
| @stll/aho-corasick | 21 | 5.0 | 5.6 ★ | — | — |
| @stll/fuzzy-search | 23 | — | — | 59.4 | — |
| @monyone/aho-corasick | 15 | 11.4 | 12.1 | — | 1.5 kB |
| ahocorasick | 12 | 18.8 | 22.9 | — | 0.8 kB |
| highlight-words-core | 15 | 238 | 3,051 | — | 1.1 kB |
| obscenity | 11 | 275 | 2,997 | — | 16.3 kB |
| mark.js | 18 | — | — | — | 6.2 kB |

<!-- /bench:summary:ja -->

In short: right on <!--f:right-->34<!--/f--> of 34 cases (the best other package: <!--f:right.other-->23<!--/f-->), and with typing mistakes and 1,000 or more terms at least <!--f:typo.times-->50<!--/f--> times faster than the other packages measured. For a few plain ASCII words, one big regular expression is faster at exact search.

まとめると、34件のうち<!--f:right-->34<!--/f-->件で正しい結果を返し（ほかで最も良いパッケージは<!--f:right.other-->23<!--/f-->件）、打ち間違いを許す検索では、1,000語以上で、測ったほかのパッケージより<!--f:typo.times-->50<!--/f-->倍以上速いです。少数の英数字の単語を完全一致で探すなら、大きな正規表現のほうが速いです。

## Install / インストール

```sh
npm install @johnmorrisdotca/korasiku
```

## Rust / Rust版

The Rust version is available as `korasiku` on crates.io. See the [Rust guide](rust/README.md).

Rust版はcrates.ioで `korasiku` として公開しています。[Rust版の使い方](rust/README.md)をご覧ください。

## Python / Python版

The Python version is available as `korasiku` on PyPI. See the [Python guide](python/README.md).

Python版はPyPIで `korasiku` として公開しています。[Python版の使い方](python/README.md)をご覧ください。

## C++ / C++版

The C++17 version is in `cpp/`. See the [C++ guide](cpp/README.md) for installation and examples.

C++17版は `cpp/` にあります。インストール方法と使用例は[C++版の使い方](cpp/README.md)をご覧ください。

## Quick start / すぐに試す

```js
import { findTerms, termFinder } from "@johnmorrisdotca/korasiku";

findTerms("Die Straße nach New\nYork", ["strasse", "new york"]);
// [ { term: "strasse", index: 0, start: 4, end: 10, edits: 0 },
//   { term: "new york", index: 1, start: 16, end: 24, edits: 0 } ]

const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
finder.find("Elisabeth bowed to Darcy.").map((match) => match.edits); // [1, 0]
finder.highlight("Darcy <3"); // <mark>Darcy</mark> &lt;3
finder.replace("Darcy bowed.", "Mr. Darcy"); // Mr. Darcy bowed.
finder.parts("Darcy bowed."); // the matches and the text between them
```

`start` and `end` are offsets into your text: `text.slice(start, end)` is the match.

`start` と `end` は元の文章の位置です。`text.slice(start, end)` が一致した部分です。

## Settings / 設定

| Setting / 設定 | Default / 初期値 | What it does / 内容 |
| --- | --- | --- |
| `wholeWords` | `true` | Only whole words / 単語単位 |
| `ignoreCase` | `true` | Capital and small letters are the same / 大文字と小文字を区別しない |
| `ignoreAccents` | `false` | `Zurich` finds `Zürich` / アクセント記号を無視する |
| `plurals` | `false` | English plurals / 英語の複数形も探す |
| `overlap` | `"longest"` | No overlapping matches, or `"all"` / 重ならない一致、または `"all"` ですべて |
| `edits` | `0` | Typing mistakes: a number, a function or `"auto"` / 許す打ち間違いの数（数値、関数、`"auto"`） |
| `keepCapitals` | `true` | With mistakes, `Quito` does not match "quite" / 打ち間違いを許しても、`Quito` は "quite" に一致しない |

`"auto"` allows none below 7 characters, one from 7 and two from 10. It is stricter than it could be, because short words are one mistake from many others: [why](docs/guides/typos.md#why-auto-starts-at-7-characters).

`"auto"` は、6文字以下の言葉では打ち間違いを許さず、7文字以上は1か所、10文字以上は2か所まで許します。短い単語はほかの多くの単語と1文字違いになるので、厳しめにしています（[理由](docs/guides/ja/typos.md)）。

## Every measure / すべての項目

The measures where another package wins are listed first. The times are provisional when the note under a table says so. `pnpm bench` measures everything again.

ほかのパッケージが勝つ項目を最初に示します。時間の値が暫定の場合は、表の下にそう書いてあります。`pnpm bench` ですべて測り直せます。

### Where others are better / ほかのパッケージが上回る項目

<!-- bench:ahead -->

Every measure in which another package does better than korasiku, taken from the results by the script that makes the tables: the best such package, and how many are ahead.

| Measure | Best other package | Its figure | korasiku | Packages ahead |
| --- | --- | ---: | ---: | ---: |
| Exact search: 10 terms | one big regular expression, \b | 1.4 | 4.9 | 4 |
| Exact search: 1,000 terms | one big regular expression, \b | 3.4 | 5.1 | 2 |
| Exact search: 10,000 terms | @stll/aho-corasick | 5.6 | 6.1 | 1 |
| Making a list ready: 10 terms | one big regular expression, Unicode | 0.0016 | 0.054 | 7 |
| Making a list ready: 1,000 terms | one big regular expression, Unicode | 0.143 | 1.3 | 7 |
| Making a list ready: 10,000 terms | one big regular expression, \b | 1.6 | 13.8 | 7 |
| With typos, against @stll/fuzzy-search: Found | @stll/fuzzy-search | 82.7 | 82.5 | 1 |
| Size in a browser: Gzipped | ahocorasick | 0.8 kB | 5.9 kB | 4 |
| Memory a list keeps: 1,000 terms | one big regular expression, Unicode | 0.2 | 2.0 | 4 |
| Memory a list keeps: 10,000 terms | one big regular expression, Unicode | 1.9 | 4.1 | 3 |
| Japanese: ms | @stll/aho-corasick | 2.8 | 12.9 | 1 |

<!-- /bench:ahead -->

<!-- bench:ahead:ja -->

korasikuより良い結果のパッケージがある項目を、表を作るスクリプトが結果からすべて抜き出したものです。最も良いパッケージと、korasikuを上回るパッケージの数を示します。

| 項目 | 最も良いパッケージ | その値 | korasiku | 上回るパッケージ数 |
| --- | --- | ---: | ---: | ---: |
| 完全一致の検索：10語 | 1つの大きな正規表現（\b） | 1.4 | 4.9 | 4 |
| 完全一致の検索：1,000語 | 1つの大きな正規表現（\b） | 3.4 | 5.1 | 2 |
| 完全一致の検索：10,000語 | @stll/aho-corasick | 5.6 | 6.1 | 1 |
| リストの準備時間：10語 | 1つの大きな正規表現（Unicode） | 0.0016 | 0.054 | 7 |
| リストの準備時間：1,000語 | 1つの大きな正規表現（Unicode） | 0.143 | 1.3 | 7 |
| リストの準備時間：10,000語 | 1つの大きな正規表現（\b） | 1.6 | 13.8 | 7 |
| 打ち間違いの検索：@stll/fuzzy-search との比較：見つけた割合 | @stll/fuzzy-search | 82.7 | 82.5 | 1 |
| ブラウザーでのサイズ：gzip後 | ahocorasick | 0.8 kB | 5.9 kB | 4 |
| リストが使うメモリ：1,000語 | 1つの大きな正規表現（Unicode） | 0.2 | 2.0 | 4 |
| リストが使うメモリ：10,000語 | 1つの大きな正規表現（Unicode） | 1.9 | 4.1 | 3 |
| 日本語の文章：ミリ秒 | @stll/aho-corasick | 2.8 | 12.9 | 1 |

<!-- /bench:ahead:ja -->

### Right results / 結果の正しさ

<!-- bench:behaviour -->

Cases right in each group. Each package is used the way its documentation gives, and an option it lacks is left out. The cases were written for this package, from what a caller would want. Some of them test choices that this package makes, such as plurals, accents and word edges in Japanese, so full marks for it here are expected and are not proof that it is better at everything.

| Package | Whole words | Capitals | Accents | Offsets | Overlaps | Phrases | Plurals | Japanese | Typos | All |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| **korasiku** | 5/5 | 3/3 | 3/3 | 5/5 | 4/4 | 3/3 | 1/1 | 5/5 | 3/3 | 34 ★ |
| one big regular expression, \b | 2/5 | 1/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 1/5 | 0/3 | 12 |
| one big regular expression, Unicode | 5/5 | 2/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 0/5 | 0/3 | 16 |
| modern-ahocorasick | 5/5 | 3/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 4/5 | 0/3 | 22 |
| @stll/aho-corasick | 5/5 | 2/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 3/5 | 0/3 | 21 |
| @stll/fuzzy-search | 5/5 | 2/3 | 2/3 | 4/5 | 3/4 | 0/3 | 0/1 | 3/5 | 2/3 | 23 |
| @monyone/aho-corasick | 2/5 | 2/3 | 0/3 | 3/5 | 3/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| ahocorasick | 2/5 | 2/3 | 0/3 | 3/5 | 1/4 | 0/3 | 0/1 | 2/5 | 0/3 | 12 |
| highlight-words-core | 2/5 | 2/3 | 2/3 | 4/5 | 0/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| obscenity | 2/5 | 1/3 | 0/3 | 4/5 | 2/4 | 0/3 | 0/1 | 1/5 | 0/3 | 11 |
| mark.js | 5/5 | 2/3 | 1/3 | 5/5 | 1/4 | 2/3 | 0/1 | 0/5 | 0/3 | 18 |

<!-- /bench:behaviour -->

<!-- bench:behaviour:ja -->

項目ごとの正しい件数です。各パッケージはドキュメントどおりに使い、ない機能は指定していません。テストの内容は、使う側が期待する結果をもとに、このパッケージのために作りました。中には、複数形、アクセント記号、日本語の単語の区切りなど、このパッケージ独自の決め方を確かめるテストもあります。そのため、このパッケージが満点なのは当然で、あらゆる点で優れているという証明にはなりません。

| パッケージ | 単語単位 | 大文字・小文字 | アクセント記号 | 位置 | 重なり | フレーズ | 複数形 | 日本語 | 打ち間違い | 合計 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---: |
| **korasiku** | 5/5 | 3/3 | 3/3 | 5/5 | 4/4 | 3/3 | 1/1 | 5/5 | 3/3 | 34 ★ |
| 1つの大きな正規表現（\b） | 2/5 | 1/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 1/5 | 0/3 | 12 |
| 1つの大きな正規表現（Unicode） | 5/5 | 2/3 | 0/3 | 4/5 | 3/4 | 0/3 | 0/1 | 0/5 | 0/3 | 16 |
| modern-ahocorasick | 5/5 | 3/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 4/5 | 0/3 | 22 |
| @stll/aho-corasick | 5/5 | 2/3 | 1/3 | 4/5 | 4/4 | 0/3 | 0/1 | 3/5 | 0/3 | 21 |
| @stll/fuzzy-search | 5/5 | 2/3 | 2/3 | 4/5 | 3/4 | 0/3 | 0/1 | 3/5 | 2/3 | 23 |
| @monyone/aho-corasick | 2/5 | 2/3 | 0/3 | 3/5 | 3/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| ahocorasick | 2/5 | 2/3 | 0/3 | 3/5 | 1/4 | 0/3 | 0/1 | 2/5 | 0/3 | 12 |
| highlight-words-core | 2/5 | 2/3 | 2/3 | 4/5 | 0/4 | 0/3 | 0/1 | 3/5 | 0/3 | 15 |
| obscenity | 2/5 | 1/3 | 0/3 | 4/5 | 2/4 | 0/3 | 0/1 | 1/5 | 0/3 | 11 |
| mark.js | 5/5 | 2/3 | 1/3 | 5/5 | 1/4 | 2/3 | 0/1 | 0/5 | 0/3 | 18 |

<!-- /bench:behaviour:ja -->

### Exact search / 完全一致の検索

<!-- bench:speed -->

Milliseconds to search 700 kB of English for names of places, whole words, capitals the same. Lower is better. — means the package was left out as too slow, or failed. Measured 2026-12-25 with Node 26.15.1 on an Apple M5 Max with 18 cores.

| Package | 10 terms | 1,000 terms | 10,000 terms |
| --- | ---: | ---: | ---: |
| **korasiku** | 4.9 ▾ | 5.1 ▾ | 6.1 ▾ |
| one big regular expression, \b | 1.4 ★ | 3.4 ★ | 6.8 |
| one big regular expression, Unicode | 3.0 | 5.6 | 20.5 |
| modern-ahocorasick (/text) | 165 | 173 | 180 |
| modern-ahocorasick, lowered | 66.4 | 77.2 | 80.1 |
| modern-ahocorasick/fast, lowered | 68.8 | 73.4 | 74.0 |
| @stll/aho-corasick | 1.5 | 5.0 | 5.6 ★ |
| @monyone/aho-corasick + word filter | 12.6 | 11.4 | 12.1 |
| ahocorasick + word filter | 10.5 | 18.8 | 22.9 |
| highlight-words-core + word filter | 2.5 | 238 | 3,051 |
| obscenity | 31.7 | 275 | 2,997 |

<!-- /bench:speed -->

<!-- bench:speed:ja -->

700 kBの英文から地名を探すのにかかる時間（ミリ秒）です。単語単位で、大文字と小文字は区別しません。小さいほど良い値です。—は、遅すぎて測定をやめたか、失敗したことを示します。2026-12-25に、Node 26.15.1を使い、Apple M5 Max（18コア）のコンピューターで測りました。

| パッケージ | 10語 | 1,000語 | 10,000語 |
| --- | ---: | ---: | ---: |
| **korasiku** | 4.9 ▾ | 5.1 ▾ | 6.1 ▾ |
| 1つの大きな正規表現（\b） | 1.4 ★ | 3.4 ★ | 6.8 |
| 1つの大きな正規表現（Unicode） | 3.0 | 5.6 | 20.5 |
| modern-ahocorasick (/text) | 165 | 173 | 180 |
| modern-ahocorasick（小文字化） | 66.4 | 77.2 | 80.1 |
| modern-ahocorasick/fast（小文字化） | 68.8 | 73.4 | 74.0 |
| @stll/aho-corasick | 1.5 | 5.0 | 5.6 ★ |
| @monyone/aho-corasick＋単語の確認 | 12.6 | 11.4 | 12.1 |
| ahocorasick＋単語の確認 | 10.5 | 18.8 | 22.9 |
| highlight-words-core＋単語の確認 | 2.5 | 238 | 3,051 |
| obscenity | 31.7 | 275 | 2,997 |

<!-- /bench:speed:ja -->

### Typing mistakes / 打ち間違い

<!-- bench:typo-speed -->

Milliseconds, lower is better. Every package is given the same rule: one edit from 7 characters, two from 10. approx-string-match has neither whole words nor capitals, so it does a simpler job and reports more matches. Measured 2026-12-25 with Node 26.15.1 on an Apple M5 Max with 18 cores.

| Package | 10 terms, 700 kB | 1,000 terms, 5 kB | 1,000 terms, 700 kB | 10,000 terms, 5 kB | 10,000 terms, 100 kB |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 18.4 ★ | 0.443 ★ | 27.5 ★ | 2.4 ★ | 21.4 ★ |
| @stll/fuzzy-search | 83.5 | 59.4 | 7,777 | 594 | 10,945 |
| approx-string-match, term by term | 34.5 | 25.2 | 3,612 | 252 | 5,272 |

<!-- /bench:typo-speed -->

<!-- bench:typo-speed:ja -->

時間（ミリ秒）は、小さいほど良い値です。どのパッケージにも同じ条件を指定しました。7文字以上は1か所、10文字以上は2か所までの打ち間違いを許します。approx-string-matchは単語単位の指定も大文字・小文字の無視もできないため、より単純な処理になり、一致も多くなります。2026-12-25に、Node 26.15.1を使い、Apple M5 Max（18コア）のコンピューターで測りました。

| パッケージ | 10語、700 kB | 1,000語、5 kB | 1,000語、700 kB | 10,000語、5 kB | 10,000語、100 kB |
| --- | ---: | ---: | ---: | ---: | ---: |
| **korasiku** | 18.4 ★ | 0.443 ★ | 27.5 ★ | 2.4 ★ | 21.4 ★ |
| @stll/fuzzy-search | 83.5 | 59.4 | 7,777 | 594 | 10,945 |
| approx-string-match（1語ずつ） | 34.5 | 25.2 | 3,612 | 252 | 5,272 |

<!-- /bench:typo-speed:ja -->

<!-- bench:found -->

Percent of misspelled terms of 5 characters or more that are found, by the rule for how many edits a term may have. Real: 3,913 misspellings that people have made (Wikipedia's list). Planted: one letter lost, added, changed or swapped in a name.

| Package | Real | Planted: characters | Planted: 1,000 places | Planted: 10,000 places |
| --- | ---: | ---: | ---: | ---: |
| "auto": 1 from 7, 2 from 10 | 82.5 | 77.9 | 67.0 | 72.2 |
| 1 from 5, 2 from 9 | 92.4 ★ | 98.0 ★ | 98.7 ★ | 97.4 ★ |
| 1 from 8, never 2 | 66.3 | 67.6 | 47.6 | 55.1 |

<!-- /bench:found -->

<!-- bench:found:ja -->

5文字以上の語を打ち間違えたもののうち、見つけた割合（％）を、1語に許す編集回数の条件ごとに示します。「実際の間違い」は、人が実際に打ち間違えた3,913件（Wikipediaの一覧）です。「作った間違い」は、名前の文字を抜く、足す、変える、入れ替える、のいずれかです。

| パッケージ | 実際の間違い | 作った間違い：登場人物名 | 作った間違い：地名1,000件 | 作った間違い：地名10,000件 |
| --- | ---: | ---: | ---: | ---: |
| "auto"：7文字以上は1、10文字以上は2 | 82.5 | 77.9 | 67.0 | 72.2 |
| 5文字以上は1、9文字以上は2 | 92.4 ★ | 98.0 ★ | 98.7 ★ | 97.4 ★ |
| 8文字以上は1、2は許さない | 66.3 | 67.6 | 47.6 | 55.1 |

<!-- /bench:found:ja -->

<!-- bench:right -->

Percent of all matches on clean text that are exact. Every match that needed an edit is counted as wrong, which is strict: some are other spellings of the term.

| Package | 444 character names | Glossary of 163 terms | 2,919 ordinary words | 1,000 places | 10,000 places |
| --- | ---: | ---: | ---: | ---: | ---: |
| "auto": 1 from 7, 2 from 10 | 96.6 | 99.2 | 95.5 | 98.1 | 96.2 |
| 1 from 5, 2 from 9 | 94.1 | 98.6 | 87.7 | 61.9 | 50.3 |
| 1 from 8, never 2 | 96.7 ★ | 99.6 ★ | 98.5 ★ | 100.0 ★ | 98.3 ★ |

<!-- /bench:right -->

<!-- bench:right:ja -->

誤字のない文章で見つかった一致のうち、完全一致の割合（％）です。打ち間違いとして一致したものはすべて誤りと数えています。中には表記の違いにすぎないものもあるので、厳しめの数え方です。

| パッケージ | 登場人物名 444件 | 用語集 163語 | ふつうの単語 2,919語 | 地名 1,000件 | 地名 10,000件 |
| --- | ---: | ---: | ---: | ---: | ---: |
| "auto"：7文字以上は1、10文字以上は2 | 96.6 | 99.2 | 95.5 | 98.1 | 96.2 |
| 5文字以上は1、9文字以上は2 | 94.1 | 98.6 | 87.7 | 61.9 | 50.3 |
| 8文字以上は1、2は許さない | 96.7 ★ | 99.6 ★ | 98.5 ★ | 100.0 ★ | 98.3 ★ |

<!-- /bench:right:ja -->

Size, memory, Japanese text, the data and its licences, and what the comparison cannot show are in [How it compares](docs/guides/comparison.md).

サイズ、メモリ、日本語の文章、データとライセンス、この比較で分からないことは、[比較](docs/guides/ja/comparison.md)にあります。

## How it works / しくみ

The terms are built into one Aho–Corasick machine (Aho and Corasick 1975), and the text is folded while it is read, so offsets are always your own. With mistakes allowed, each term is cut into one more piece than its mistakes, so one piece is in the text unchanged (Wu and Manber 1992; Li and others 2011). Only around a piece is the whole term compared. More, with the papers and what was tried for speed: [How it works](docs/guides/how-it-works.md).

言葉は一つのAho–Corasickオートマトンにまとめます（AhoとCorasick、1975年）。文章は読みながら大文字・小文字などをそろえるので、位置は元の文章のものです。打ち間違いを許すときは、それぞれの言葉を、許す打ち間違いの数より一つ多い部分に分けます。少なくとも一つの部分は文章にそのまま残るので（WuとManber、1992年。Liほか、2011年）、言葉全体の比較は、その部分の周りだけで行います。参考論文と、速くするために試したことは[しくみ](docs/guides/ja/how-it-works.md)にあります。

## Notes and limits / 注意点と制限

- A match with mistakes is the fewest character edits, not sound or meaning.
  打ち間違いを含む一致は、文字の編集回数の少なさだけで判断します。発音や意味は考えません。
- With thousands of short names, many ordinary words are one mistake from a name.
  短い名前が何千もあると、ふつうの単語の多くが名前と1文字違いになります。
- Japanese has no word edges, and typing mistakes in Japanese have not been measured.
  日本語には単語の区切りがありません。日本語の打ち間違いは測っていません。
- No word forms but English plurals, no streaming, and no adding terms to a finder.
  英語の複数形以外の変化形には対応していません。ストリーミングや、作ったあとでの言葉の追加もできません。

All of them: [Notes and limits](docs/guides/notes-and-limits.md). すべては[注意点と制限](docs/guides/ja/notes-and-limits.md)にあります。

## Coming from another package / ほかのパッケージからの移行

[From mark.js, highlight-words-core or one big regular expression](docs/guides/from-other-packages.md), side by side. To keep Japanese matches on word borders, or to suggest spellings: [With Kirimoji and Ludishtein](docs/guides/recipes.md).

[mark.js、highlight-words-core、大きな正規表現からの移行](docs/guides/ja/from-other-packages.md)を並べて説明しています。日本語の一致を単語の区切りに合わせたい場合や、つづりを提案したい場合は、[KirimojiやLudishteinと組み合わせる](docs/guides/ja/recipes.md)をご覧ください。

## Guides / ガイド

| Guide | ガイド |
| --- | --- |
| [Getting started](docs/guides/getting-started.md) | [はじめに](docs/guides/ja/getting-started.md) |
| [Settings](docs/guides/options.md) | [設定](docs/guides/ja/options.md) |
| [Typing mistakes](docs/guides/typos.md) | [打ち間違い](docs/guides/ja/typos.md) |
| [In a web page](docs/guides/in-a-web-page.md) | [ウェブページで使う](docs/guides/ja/in-a-web-page.md) |
| [How it compares](docs/guides/comparison.md) | [比較](docs/guides/ja/comparison.md) |
| [Troubleshooting](docs/guides/troubleshooting.md) | [困ったときは](docs/guides/ja/troubleshooting.md) |

## The name / 名前

Korasiku is how Corasick is pronounced in Japanese (コラシック).

Korasiku（コラシック）は、Corasickの日本語読みです。

## Contributing / 開発への参加

[Contributing](CONTRIBUTING.md) has the commands and says how a change is judged. To cite the package, use
[CITATION.cff](CITATION.cff) or "Cite this repository" on GitHub.

コマンドと、変更を受け入れる基準は [Contributing](CONTRIBUTING.md) にあります（英語）。このパッケージを引用するときは、
[CITATION.cff](CITATION.cff) か、GitHubの「Cite this repository」を使ってください。

## The family / ファミリー

<!-- family:start (made by kazoku-family-readme from @johnmorrisdotca/kazoku-ui/family-template; change that, not this) -->
Korasiku is one of a family of small packages, all made for the same site. [See them all](https://johnmorrisdotca.github.io/).
Each is at [github.com/johnmorrisdotca](https://github.com/johnmorrisdotca) or [github.com/spxis](https://github.com/spxis). Each is MIT unless it says otherwise.

Korasiku は、同じサイトのために作られた小さなパッケージのファミリーの一つです。すべてのパッケージは[一覧ページ](https://johnmorrisdotca.github.io/)で見られます。どのパッケージも上の2つのアカウントのどちらかにあります。特に書かれていなければ、ライセンスは MIT です。

**Text tools / テキストツール**

- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Ludishtein](https://github.com/johnmorrisdotca/ludishtein) (ルーディシュタイン), [demo](https://johnmorrisdotca.github.io/ludishtein/): the closest word in a list.
  いちばん近い単語の検索。

**Developer tools / 開発ツール**

- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。
- [REST in Pieces](https://github.com/spxis/rest-in-pieces) (レスト・イン・ピーシーズ), [demo](https://spxis.github.io/rest-in-pieces/): seeded test data and REST APIs.
  シード値で再現できるテストデータと REST API。
- [SumiLabu Client](https://github.com/johnmorrisdotca/sumilabu-client) (スミラブ・クライアント), [demo](https://johnmorrisdotca.github.io/sumilabu-client/): a ticket and telemetry client.
  チケットとテレメトリーのクライアント。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。

**Countries & places / 国と地域**

- [Address Plus](https://github.com/johnmorrisdotca/address-plus) (アドレスプラス), [demo](https://johnmorrisdotca.github.io/address-plus/): address parsing and formatting.
  住所の解析と整形。
- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Chizu](https://github.com/johnmorrisdotca/chizu) (地図), [demo](https://johnmorrisdotca.github.io/chizu/): maps of the world and its regions.
  世界と各地域の地図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kinshu](https://github.com/johnmorrisdotca/kinshu) (金種), [demo](https://johnmorrisdotca.github.io/kinshu/): currencies, cash and exchange rates.
  通貨、現金、為替レート。
- [Kuni](https://github.com/johnmorrisdotca/kuni) (国), [demo](https://johnmorrisdotca.github.io/kuni/): countries and their regions.
  世界の国と行政区画。

**Language / ことばと文字**

- [Bushu](https://github.com/johnmorrisdotca/bushu) (部首), [demo](https://johnmorrisdotca.github.io/bushu/): find a kanji by its parts.
  漢字を部品から探す。
- [Hikidashi](https://github.com/johnmorrisdotca/hikidashi) (引き出し), [demo](https://johnmorrisdotca.github.io/hikidashi/): tools for Japanese text.
  日本語の文章に使える小さなツール。
- [Jisho](https://github.com/johnmorrisdotca/jisho) (辞書), [demo](https://johnmorrisdotca.github.io/jisho/): Japanese words and kanji.
  日本語の単語と漢字。
- [Kirimoji](https://github.com/johnmorrisdotca/kirimoji) (切り文字), [demo](https://johnmorrisdotca.github.io/kirimoji/): a Japanese word splitter, with readings.
  日本語の文章の分かち書きと読み。
- [Kotoba](https://github.com/johnmorrisdotca/kotoba) (言葉), [demo](https://johnmorrisdotca.github.io/kotoba/): word lists and word-game rules.
  単語リストとことば遊びのルール。
- [Nanori](https://github.com/johnmorrisdotca/nanori) (名乗り), [demo](https://johnmorrisdotca.github.io/nanori/): Japanese names for test data.
  テストデータ用の日本人の名前。

**Icons & drawings / アイコンとイラスト**

- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Hako Devices](https://github.com/johnmorrisdotca/hako-devices) (箱), [demo](https://johnmorrisdotca.github.io/hako-devices/): computer, phone and console drawings.
  コンピューター、携帯電話、ゲーム機の図。
- [Hata](https://github.com/johnmorrisdotca/hata) (旗), [demo](https://johnmorrisdotca.github.io/hata/): flags as SVG.
  SVG の旗。
- [Kamon Crests](https://github.com/johnmorrisdotca/kamon-crests) (家紋), [demo](https://johnmorrisdotca.github.io/kamon-crests/): Japanese family crests as SVG.
  日本の家紋を SVG で。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Koyomi Calendars](https://github.com/johnmorrisdotca/koyomi-calendars) (暦), [demo](https://johnmorrisdotca.github.io/koyomi-calendars/): calendar icons and calendars as SVG.
  SVG のカレンダーアイコンと月間カレンダー。

**Fonts / フォント**

- [Asanova](https://github.com/johnmorrisdotca/asanova) (アサノヴァ), [demo](https://johnmorrisdotca.github.io/asanova/): a single-case Latin and kana display font.
  欧文大文字とかなの見出し用書体。
- [Kamon Font](https://github.com/johnmorrisdotca/kamon-font) (家紋フォント), [demo](https://johnmorrisdotca.github.io/kamon-font/): Japanese family crests as a font. Not on npm yet.
  日本の家紋を収録したフォント。npm ではまだ公開していません。
- [Microma JP](https://github.com/johnmorrisdotca/michroma-jp) (ミクロマ), [demo](https://johnmorrisdotca.github.io/michroma-jp/): a wide Latin and kana display font.
  横長の欧文・かなの見出し用書体。
- [Moji Editor](https://github.com/johnmorrisdotca/moji-editor) (文字エディター), [demo](https://johnmorrisdotca.github.io/moji-editor/): an open-source glyph editor.
  フォントの字形を描くオープンソースのエディター。

**Sports / スポーツ**

- [Dougu Sports](https://github.com/johnmorrisdotca/dougu-sports) (道具), [demo](https://johnmorrisdotca.github.io/dougu-sports/): sports emblems and gear as SVG.
  SVG のスポーツのエンブレムと用具。
- [Kyogijo Stadiums](https://github.com/johnmorrisdotca/kyogijo-stadiums) (競技場), [demo](https://johnmorrisdotca.github.io/kyogijo-stadiums/): sports venues drawn to scale.
  縮尺どおりに描いた競技場。
- [Meigen Sports](https://github.com/johnmorrisdotca/meigen-sports) (名言), [demo](https://johnmorrisdotca.github.io/meigen-sports/): sports quotations and history.
  スポーツの名言と歴史。
- [Senshu Jerseys](https://github.com/johnmorrisdotca/senshu-jerseys) (選手), [demo](https://johnmorrisdotca.github.io/senshu-jerseys/): sports jerseys and kits as SVG.
  SVG のスポーツ用ジャージとユニフォーム。
- [Taisen Brackets](https://github.com/johnmorrisdotca/taisen-brackets) (対戦), [demo](https://johnmorrisdotca.github.io/taisen-brackets/): tournament brackets as SVG.
  SVG のトーナメント表。

**Space Program X**

- [Chikyu Earth](https://github.com/johnmorrisdotca/chikyu-earth) (地球), [demo](https://johnmorrisdotca.github.io/chikyu-earth/): a line-drawn globe.
  線画の地球儀。
- [Hoshi Stars](https://github.com/johnmorrisdotca/hoshi-stars) (星), [demo](https://johnmorrisdotca.github.io/hoshi-stars/): stars, constellations and sky maps.
  恒星、星座、星図。
- [Uchusen Rockets](https://github.com/johnmorrisdotca/uchusen-rockets) (宇宙船), [demo](https://johnmorrisdotca.github.io/uchusen-rockets/): rocket drawings and 3D views.
  ロケットの図と3D表示。
- [Wakusei Planets](https://github.com/johnmorrisdotca/wakusei-planets) (惑星), [demo](https://johnmorrisdotca.github.io/wakusei-planets/): the Sun, planets and moons.
  太陽、惑星、衛星。

**Games — board / ボードゲーム**

- [Domino](https://github.com/johnmorrisdotca/domino) (ドミノ), [demo](https://johnmorrisdotca.github.io/domino/): dominoes and Mexican Train.
  ドミノとメキシカントレイン。
- [Gunjin](https://github.com/johnmorrisdotca/gunjin) (軍人), [demo](https://johnmorrisdotca.github.io/gunjin/): hidden-rank strategy games.
  駒の階級を隠して遊ぶ戦略ゲーム。
- [Narabe](https://github.com/johnmorrisdotca/narabe) (並べ), [demo](https://johnmorrisdotca.github.io/narabe/): abstract board games on one engine.
  一つのエンジンで動くアブストラクトゲーム。
- [Sugoroku](https://github.com/johnmorrisdotca/sugoroku) (双六), [demo](https://johnmorrisdotca.github.io/sugoroku/): backgammon and its variants.
  バックギャモンとその派生ルール。
- [Tenka](https://github.com/johnmorrisdotca/tenka) (天下), [demo](https://johnmorrisdotca.github.io/tenka/): a conquest game on a real map.
  実際の地図で遊ぶ征服ゲーム。

**Games — cards & tiles / カードと牌のゲーム**

- [Fuda Cards](https://github.com/johnmorrisdotca/fuda-cards) (札), [demo](https://johnmorrisdotca.github.io/fuda-cards/): frames for collectible cards.
  コレクション用のカード枠。
- [Hitotsu](https://github.com/johnmorrisdotca/hitotsu) (一つ), [demo](https://johnmorrisdotca.github.io/hitotsu/): a coloured-card shedding game.
  色つきのカードを出し切るゲーム。
- [Jarajara](https://github.com/johnmorrisdotca/jarajara) (ジャラジャラ), [demo](https://johnmorrisdotca.github.io/jarajara/): mahjong tiles as SVG.
  SVG の麻雀牌。
- [Kumimoji](https://github.com/johnmorrisdotca/kumimoji) (組み文字), [demo](https://johnmorrisdotca.github.io/kumimoji/): a fast crossword tile game.
  文字タイルをクロスワードのように並べて速さを競うゲーム。
- [Toranpu](https://github.com/johnmorrisdotca/toranpu) (トランプ), [demo](https://johnmorrisdotca.github.io/toranpu/): playing cards and solitaire.
  トランプとソリティア。

**Games — puzzles / パズルゲーム**

- [Houseki](https://github.com/johnmorrisdotca/houseki) (宝石), [demo](https://johnmorrisdotca.github.io/houseki/): gem matching puzzles.
  宝石をそろえるパズル。
- [Jirai](https://github.com/johnmorrisdotca/jirai) (地雷), [demo](https://johnmorrisdotca.github.io/jirai/): minesweeper with no guessing.
  当てずっぽうに頼らず解けるマインスイーパー。
- [Karakuri](https://github.com/johnmorrisdotca/karakuri) (からくり), [demo](https://johnmorrisdotca.github.io/karakuri/): eight hyper-casual puzzles.
  手軽に遊べる8種類のパズル。
- [Kazu](https://github.com/johnmorrisdotca/kazu) (数), [demo](https://johnmorrisdotca.github.io/kazu/): Sudoku and other number puzzles.
  ナンプレなどの数字パズル。
- [Kyuubu](https://github.com/johnmorrisdotca/kyuubu) (キューブ), [demo](https://johnmorrisdotca.github.io/kyuubu/): a cube puzzle, 2×2 to 7×7.
  回して遊ぶキューブパズル（2×2〜7×7）。
- [Meikyuu](https://github.com/johnmorrisdotca/meikyuu) (迷宮), [demo](https://johnmorrisdotca.github.io/meikyuu/): mazes on grids of many shapes.
  さまざまな形のマスで作る迷路。
- [Suido](https://github.com/johnmorrisdotca/suido) (水道), [demo](https://johnmorrisdotca.github.io/suido/): a pipe puzzle.
  パイプをつなぐパズル。
- [Tobiishi](https://github.com/johnmorrisdotca/tobiishi) (飛び石), [demo](https://johnmorrisdotca.github.io/tobiishi/): peg solitaire.
  ペグ・ソリティア。
- [Tsunagi](https://github.com/johnmorrisdotca/tsunagi) (繋ぎ), [demo](https://johnmorrisdotca.github.io/tsunagi/): a connect-the-pairs puzzle.
  線をつなぐ論理パズル。

**Games — dice & random / ダイスと乱数**

- [Korokoro](https://github.com/johnmorrisdotca/korokoro) (コロコロ), [demo](https://johnmorrisdotca.github.io/korokoro/): dice and their odds.
  ダイスと出目の確率。
- [Tane](https://github.com/johnmorrisdotca/tane) (種), [demo](https://johnmorrisdotca.github.io/tane/): seeded random numbers.
  シード値で再現できる乱数。


**This package is Korasiku.** All the demos share one header and footer and link to each other.

**このパッケージは Korasiku です。** デモはすべて同じヘッダーとフッターを使っていて、どのデモからもほかのデモに移れます。
<!-- family:end -->

## Licence and credits / ライセンスとクレジット

[MIT](LICENSE) © John Morris. The method is Aho and Corasick's, and the others are credited in [How it works](docs/guides/how-it-works.md). The data used in the comparison and its licences are listed in [How it compares](docs/guides/comparison.md).

[MIT](LICENSE) © John Morris。方法はAhoとCorasickによるもので、そのほかの参考論文は[しくみ](docs/guides/ja/how-it-works.md)に記しています。比較に使ったデータとライセンスは[比較](docs/guides/ja/comparison.md)にあります。

# Korasiku コラシック — C++17

Search a UTF-8 text for many terms at once, including misspellings. Korasiku 0.1.0 uses only the C++ standard library.

UTF-8の文章から多くの語をまとめて探します。打ち間違いにも対応します。Korasiku 0.1.0はC++の標準ライブラリだけを使います。

## Install / インストール

From the repository root, use CMake 3.21 or later and a C++17 compiler. The tests run the example below and check the shared search cases.

リポジトリのルートで、CMake 3.21以降とC++17対応のコンパイラーを使います。テストでは下の使用例を実行し、各言語に共通の検索結果を照合します。

```sh
cmake -S cpp -B cpp/build -DCMAKE_BUILD_TYPE=Release
cmake --build cpp/build --config Release --parallel 8
ctest --test-dir cpp/build -C Release --output-on-failure
cmake --install cpp/build --config Release --prefix cpp/installed
```

Set `CMAKE_PREFIX_PATH` to the full path of `installed` when configuring your project. Add these lines to your `CMakeLists.txt` after defining `your_program`. With MSVC, use `/utf-8` for source files containing UTF-8 literals.

自分のプロジェクトを構成するときは、`CMAKE_PREFIX_PATH` に `installed` の絶対パスを指定します。`CMakeLists.txt` で `your_program` を定義した後に次の2行を加えます。MSVCでUTF-8の文字列リテラルを使うときは `/utf-8` を指定してください。

```cmake
find_package(korasiku 0.1 REQUIRED)
target_link_libraries(your_program PRIVATE korasiku::korasiku)
```

## Quick start / すぐに試す

```cpp
#include <iostream>
#include <korasiku.hpp>

int main() {
    korasiku::Options options;
    options.edits = korasiku::Edits::automatic();
    const auto finder = korasiku::build({"Elizabeth", "猫"}, options);
    const std::string text = "Elisabeth saw a 🐈猫.";
    for (const auto &m : finder.find(text)) {
        std::cout << m.text() << " -> " << m.term << " (" << m.edits << ")\n";
    }
    const auto cat = korasiku::find_once(text, {"猫"}).at(0);
    std::cout << cat.start << ' ' << cat.utf16().first << ' ' << cat.characters().first << '\n';
    std::cout << finder.highlight(text) << '\n';
}
```

The first match takes one edit. The second is exact. The last `猫` starts at byte 20, UTF-16 unit 18 and code point 17.

最初の語は1文字の打ち間違いを含み、次の語は完全一致です。最後の `猫` が始まる位置は、バイトで20、UTF-16の単位で18、コードポイントで17です。

## Ownership and offsets / データの所有と位置

`build(terms, options)` prepares a `Finder` from a `std::vector<std::string>`. It owns the terms, copying an lvalue or taking a moved vector. Each `Match` owns its `term` and gives its zero-based `index` and `edits`. Use `find_once(text, terms, options)` for one search. Both functions accept default options.

`build(terms, options)` は `std::vector<std::string>` から検索器 `Finder` を作ります。検索器が語の一覧を所有し、左辺値はコピー、ムーブしたベクターはそのまま受け取ります。各 `Match` は `term` を所有し、一覧の先頭を0とした番号 `index` と編集回数 `edits` を返します。検索が1回だけなら `find_once(text, terms, options)` を使えます。どちらも設定を省略できます。

The caller owns the text. `find` and `parts` take a `std::string_view`. Keep its bytes alive and unchanged while using the returned matches or parts. `Match::text()` and `Part::text` are views into those bytes. `replace` and `highlight` return new strings.

文章は呼び出し側が所有します。`find` と `parts` は `std::string_view` を受け取ります。返された一致や区間を使っている間は、元の文章を変更せずに保持してください。`Match::text()` と `Part::text` はその文章を参照します。`replace` と `highlight` は新しい文字列を返します。

`start` and `end` are zero-based byte offsets, with `end` just after the match. `utf16()` and `characters()` return the same half-open span as a pair of UTF-16 unit or Unicode code-point offsets. Each call counts from the start of the text.

`start` と `end` は先頭を0とするバイト位置です。`end` は一致した部分の直後を指します。`utf16()` と `characters()` は同じ範囲の開始位置と終了位置を、UTF-16の単位またはUnicodeのコードポイントで返します。呼び出すたびに文章の先頭から数えます。

## Options / 設定

By default, `whole_words` and `ignore_case` are true. Set `whole_words` to false to search inside words. Japanese terms can match without spaces. Set `ignore_accents` to true to ignore accents or `plurals` to true to include English plurals. The first spelling of each folded term wins. Empty forms are skipped.

標準では `whole_words` と `ignore_case` がtrueです。`whole_words` をfalseにすると単語の途中も探します。日本語の語は前後に空白がなくても一致します。`ignore_accents` をtrueにするとアクセントを無視し、`plurals` をtrueにすると英語の複数形も探します。比較用に変換した形が同じ語は、一覧の先頭に近いものを返します。変換後に空になる語は飛ばします。

`edits` defaults to zero. A number permits that many insertions, deletions, substitutions or swaps of neighbours. `Edits::automatic()` allows one edit from seven characters and two from ten, excluding spaces. `Edits::by_term` takes a function of the original spelling, called once for each distinct nonempty form during preparation. The limit is rounded down and capped below half the term length. With `keep_capitals` enabled by default, a capitalized name cannot match a lowercase start with edits.

`edits` の初期値は0です。数値を指定すると、その回数まで文字の挿入、削除、置き換え、隣り合う文字の入れ替えを許します。`Edits::automatic()` は空白を除いて7文字から1回、10文字から2回まで許します。`Edits::by_term` に渡した関数は、検索の準備中に変換後の形が異なる空でない語ごとに1回、元の表記を引数として呼ばれます。回数は小数点以下を切り捨て、語の長さの半分未満に制限します。標準では `keep_capitals` がtrueで、大文字で始まる名前を打ち間違いも含めて探すときは、小文字で始まるものを除きます。

`Overlap::longest` chooses non-overlapping matches, usually preferring exact matches, then earlier starts and longer stretches. A long misspelling can take precedence over short exact matches inside it. `Overlap::all` keeps all exact matches and the best non-overlapping matches with edits for each term.

`Overlap::longest` は重ならない一致を選びます。通常は完全一致を優先し、次に開始位置が早いもの、同じ位置では長いものを選びます。長い語に打ち間違いがある場合、その中にある短い完全一致よりも優先することがあります。`Overlap::all` は完全一致をすべて残し、打ち間違いのある一致は語ごとに重ならない最良のものを選びます。

## Text and HTML / 文章とHTML

`parts` groups overlapping matches and includes the plain text between them. `replace(text, by)` accepts a string or a function taking the match and the matched text. It skips matches that start inside an earlier replacement. `highlight` escapes HTML and wraps each matched stretch in `<mark>`. Use `HighlightOptions` to choose the tag, class and attributes. The attribute function receives the first match in the stretch.

`parts` は重なる一致をひとまとめにし、一致の間の文章も返します。`replace(text, by)` には文字列か、一致と元の文章の該当部分を受け取る関数を渡します。すでに置き換えた範囲の中から始まる一致は飛ばします。`highlight` はHTMLの特殊文字をエスケープし、一致した部分を `<mark>` で囲みます。`HighlightOptions` でタグ、クラス、属性を指定できます。属性を決める関数には、その区間の最初の一致を渡します。

## Errors and threads / エラーとスレッド

Invalid UTF-8, negative or NaN edit limits, invalid overlap settings and invalid HTML names throw `std::invalid_argument` with a message beginning `korasiku: `. A UTF-8 error gives the byte offset of the invalid sequence. Several threads can use the same prepared finder concurrently.

UTF-8が不正な場合、編集回数が負の数やNaNの場合、重なり方の設定やHTMLの名前が不正な場合は、`korasiku: ` で始まるメッセージを持つ `std::invalid_argument` を投げます。UTF-8のエラーでは、不正なバイト列の開始位置も示します。準備済みの検索器は複数のスレッドから同時に使えます。

## Unicode and tests / Unicodeとテスト

The tables use Unicode 17.0. Run `node scripts/rust-tables.mjs --cpp` with Node 26.15.1 to regenerate them. Folding applies NFKC to characters starting in the half-width and full-width block, then case conversion if enabled, then NFD.

Unicode 17.0の表を使います。表を作り直すにはNode 26.15.1で `node scripts/rust-tables.mjs --cpp` を実行します。半角・全角形の範囲の文字から始まる場合はNFKCで正規化し、設定に応じて大文字と小文字をそろえた後、NFDで正規化します。

The tests check byte, UTF-16 and code-point offsets for `test/cases.json` and 20,000 random inputs. To regenerate the latter with the JavaScript package, run `pnpm build` followed by `node cpp/test/random.mjs`. For a single-threaded benchmark against a loop over the terms, configure with `-DKORASIKU_BENCHMARK=ON` and run `korasiku_benchmark` from the release build.

テストでは `test/cases.json` とランダムに作った20,000件の入力について、バイト、UTF-16、コードポイントの位置を照合します。JavaScriptパッケージで後者を作り直すには、`pnpm build` の後に `node cpp/test/random.mjs` を実行します。語を一つずつ調べる方法と1スレッドで検索時間を比べるには、`-DKORASIKU_BENCHMARK=ON` を指定して構成し、リリースビルドの `korasiku_benchmark` を実行します。

## Licence / ライセンス

MIT © John Morris. The search uses Aho and Corasick's algorithm and the partitioning methods of Wu and Manber and Li et al. The papers are listed in [How it works](https://johnmorrisdotca.github.io/korasiku/docs/guides/how-it-works.html).

MIT © John Morris。検索にはAhoとCorasickのアルゴリズムと、WuとManber、Liらによる語の分割方法を使います。参考論文は[しくみ](https://johnmorrisdotca.github.io/korasiku/docs/ja/guides/how-it-works.html)に記しています。

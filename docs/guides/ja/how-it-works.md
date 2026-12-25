---
title: "しくみ"
section: explanation
order: 5
description: "使っている方法と参考論文、速くするために試したこと。"
---

## 文章を一度読むだけ

言葉は、大文字・小文字、文字の形、指定があればアクセント記号をそろえてから、一つのオートマトンにまとめます（AhoとCorasick、1975年）。文章は1文字ずつ読みながら同じようにそろえるので、一致はすべて元の文章の位置で返します。言葉の数が増えても、検索時間はあまり増えません。単語の区切りは、一致の始まりと終わりで確認します。

## 打ち間違い

*k*か所まで打ち間違いを許す言葉は、*k*＋1個の部分に分けます。打ち間違えた単語にも、どれか一つの部分はそのまま残ります（WuとManber、1992年。Li、Deng、Wang、Feng、2011年）。部分は別のオートマトンにまとめます。文章の中で部分が見つかった周りでだけ、言葉全体を編集距離の表で比べます。隣り合う2文字の入れ替えは1か所と数えます（Damerau、1964年）。切れ目をまたぐ入れ替えのために、部分を追加しています。

## 一致の選び方

一致が重なる場合は、完全一致を優先し、次に始まりが早いもの、次に長いものを選びます。打ち間違えた長い名前が、その中の正しくつづられた1語に隠れないようにしています。

## 単純な版との照合

テストには、文章のすべての部分をすべての言葉と比べる、遅いが分かりやすい検索があります。何千組ものランダムなリストと文章で、パッケージが同じ結果を返すことを確認しています。

## 速くするために試したこと

完全一致の検索では、三つの方法を試して測りましたが、どれも採用しませんでした。単語の始まりからだけ探し、最初の2文字で絞り込む方法（NavarroとRaffinot、2002年による）は、JavaScriptでは全部の文字を読むより遅くなりました。単語の途中から始まる候補をオートマトンから外し、単語の残りを飛ばす方法は、速くなりませんでした。ブロックごとに読み飛ばす絞り込み（WuとManber、1994年。元はCommentz-Walter、1979年）は、試作では言葉が10個のとき、単純な文章を約4倍速く読み飛ばせました。しかし、文字をそろえると長さが変わる（ß、ソフトハイフン、連続する空白）ので、単純な部分にしか使えません。この版には入っていません。

## 参考論文

- Aho, A. V. and Corasick, M. J. (1975). Efficient string matching: an aid to bibliographic search. *Communications of the ACM* 18(6).
- Commentz-Walter, B. (1979). A string matching algorithm fast on the average. *ICALP*, LNCS 71.
- Damerau, F. J. (1964). A technique for computer detection and correction of spelling errors. *Communications of the ACM* 7(3).
- Li, G., Deng, D., Wang, J. and Feng, J. (2011). Pass-Join: a partition-based method for similarity joins. *PVLDB* 5(3).
- Navarro, G. and Raffinot, M. (2002). *Flexible Pattern Matching in Strings.* Cambridge University Press.
- Wu, S. and Manber, U. (1992). Fast text searching allowing errors. *Communications of the ACM* 35(10).
- Wu, S. and Manber, U. (1994). *A fast algorithm for multi-pattern searching.* Technical report TR-94-17, University of Arizona.

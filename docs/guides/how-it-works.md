---
title: "How it works"
section: explanation
order: 5
description: "The method, the papers it comes from, and what was tried for speed."
---

## One pass over the text

The terms are folded (capitals, forms of a character, accents if asked) and built into one machine, after Aho and Corasick (1975). The text is folded while it is read, one character at a time, so every match is given as offsets into the text as it was. The time to search does not grow much with the number of terms. Word edges are checked where a match begins and ends.

## Typing mistakes

A term that may have *k* mistakes is cut into *k* + 1 pieces. One piece must still be in a misspelled word, unchanged (Wu and Manber 1992; Li, Deng, Wang and Feng 2011). The pieces go into a second machine. Only around a piece found in the text is the whole term compared with it, by a table of edit distances that counts a swap of neighbours as one (Damerau 1964). Extra pieces cover a swap across a cut.

## Choosing matches

Of matches that overlap, exact ones come first, then the one that starts first, then the longest. A misspelled long name is not hidden by one correctly spelled word inside it.

## Held to a simple version

The tests include a slow, obvious search that compares every stretch of a text with every term, and the package must give the same answers on thousands of random lists and texts.

## What was tried for speed

For exact search, three ideas were measured and not kept. Searching only from the starts of words, with a filter on the first two letters (after Navarro and Raffinot 2002), was slower in JavaScript than reading every character. Dropping the endings that start inside a word from the machine, and passing over the rest of the word, was no faster. A block-shift filter (Wu and Manber 1994, after Commentz-Walter 1979) passed over plain text about four times faster with ten terms in a trial, but folding changes lengths (ß, soft hyphens, runs of spaces), so it could serve only stretches of plain text. It is not in this version.

## Papers

- Aho, A. V. and Corasick, M. J. (1975). Efficient string matching: an aid to bibliographic search. *Communications of the ACM* 18(6).
- Commentz-Walter, B. (1979). A string matching algorithm fast on the average. *ICALP*, LNCS 71.
- Damerau, F. J. (1964). A technique for computer detection and correction of spelling errors. *Communications of the ACM* 7(3).
- Li, G., Deng, D., Wang, J. and Feng, J. (2011). Pass-Join: a partition-based method for similarity joins. *PVLDB* 5(3).
- Navarro, G. and Raffinot, M. (2002). *Flexible Pattern Matching in Strings.* Cambridge University Press.
- Wu, S. and Manber, U. (1992). Fast text searching allowing errors. *Communications of the ACM* 35(10).
- Wu, S. and Manber, U. (1994). *A fast algorithm for multi-pattern searching.* Technical report TR-94-17, University of Arizona.

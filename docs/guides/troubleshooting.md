---
title: "Troubleshooting"
section: troubleshooting
order: 11
description: "Errors you may see, and why a term is not found."
---

## Errors

Wrong calls throw a `TypeError` that starts with `korasiku:`: a term that is not a string, `edits` below 0 or not a number, an `overlap` other than `"longest"` or `"all"`, a tag or attribute name that would break the HTML.

## A term is not found

- It is inside a longer word: `wholeWords` is on.
- It differs by an accent: set `ignoreAccents`.
- It is misspelled: set `edits`. `"auto"` allows none below 7 characters.
- Its first letter lost its capital: set `keepCapitals: false`.
- A longer term or an exact one overlaps it: set `overlap: "all"`.
- Two terms fold to the same word (`Cat` and `cat`): only the first is reported.

## Too many matches with mistakes

Raise the limit: `edits: (term) => (term.length >= 8 ? 1 : 0)`.

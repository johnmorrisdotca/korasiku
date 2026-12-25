---
title: "Notes and limits"
section: explanation
order: 10
description: "What it does not do, and where to take care."
---

- A match with mistakes is the fewest character edits, not sound or meaning.
- With thousands of short names, many ordinary words are one edit from a name. `"auto"` starts at 7 characters for that reason; [choose your own limit](typos.md#choose-your-own-limit) with care.
- A misspelled first letter that changes the capital (`paris` for `Paris`) is not found with mistakes unless `keepCapitals` is `false`.
- A term that starts or ends with a letter is not matched, with mistakes, by a stretch that starts or ends with punctuation.
- No word forms but English plurals. No Turkish dotless i rules.
- Japanese has no word edges: a term is found wherever its characters are. [Kirimoji](recipes.md) can help. Typing mistakes in Japanese have not been measured.
- The low line `_` is part of a word, as in a regular expression.
- Exact search is not faster than one big regular expression for a few plain ASCII terms.
- No streaming, no saving of a prepared list, and no adding terms to a finder: make a new one.
- A list is kept in memory; 100,000 terms with mistakes allowed take about a hundred megabytes.

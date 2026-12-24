# Trial: corassic

Problem: find every place where any of thousands of names or terms appears in a text, also when a term is misspelled.

## What "better" means (written before any code, 24 December 2026)

| Measure | Worth building if | Not worth building if |
|---|---|---|
| Right results, exact: folding, offsets, whole words, overlaps, phrases, Japanese, plurals | every case right, and every package compared gets some of them wrong or needs the caller to write the missing part | one JavaScript package already gets them right |
| Speed, exact, 1,000 terms and more | search at least 3 times faster than one big regular expression, and no more than 1.5 times slower than the fastest package that gives right results | the big regular expression or a package with right results is as fast or faster by more than that |
| Typos: right and wrong matches on real text | with the default rule, at least 85% of one-edit misspellings of terms of 5 characters or more are found, and at least 90% of all matches are right | the default rule cannot reach both |
| Typos: speed with 1,000 terms and more | at least 10 times faster than the best existing way | less than 3 times faster |
| Size in a browser | 8 kB or less, minified and gzipped | more than 20 kB |

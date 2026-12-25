# korasiku

## Facts

|                           |                                                                        |
| ------------------------- | ---------------------------------------------------------------------- |
| Package                   | `@johnmorrisdotca/korasiku`                                            |
| Repo                      | `johnmorrisdotca/korasiku` (public, not made yet)                      |
| Board                     | `modules`                                                              |
| Title prefix and `--area` | `korasiku`                                                             |
| Ports                     | 9275 to 9299: 9275 the demo, 9276 the tests, 9277 and up for worktrees |
| Checks                    | `pnpm check`, `pnpm docs:check`, `pnpm test:usage`; `pnpm dev` serves the demo on 9275 |

## Rules of this package

- Finds where any of many terms appear in a text. No runtime dependencies.
- Correct results come first. `test/slow.ts` is the obvious reference; a change for speed changes no result.
- `test/cases.json` is what every version in every language must give.
- Offsets are always into the text as it was given.
- Original code only, from published papers. Never open another package's source.
- Another package is compared the fastest way its documentation gives, its results are checked, and a test in which it wins stays in.

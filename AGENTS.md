# corassic

## Facts

|                           |                                                                        |
| ------------------------- | ---------------------------------------------------------------------- |
| Package                   | `@johnmorrisdotca/corassic` (private until a release is decided)       |
| Board                     | `modules`                                                              |
| Title prefix and `--area` | `corassic`                                                             |
| Ports                     | 9275 to 9299: 9275 the demo, 9276 the tests, 9277 and up for worktrees |
| Checks                    | `pnpm check`                                                           |

## Rules of this package

- Finds where any of many terms appear in a text. No runtime dependencies.
- Correct results come first. `test/slow.ts` is the obvious reference; a change for speed changes no result.
- Offsets are always into the text as it was given.
- Original code only, from published papers. Never open another package's source.
- Another package is compared the fastest way its documentation gives, its results are checked, and a test in which it wins stays in.

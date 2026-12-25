# Contributing

```sh
pnpm install
pnpm check
pnpm docs:check
pnpm test:usage
```

- The package has no runtime dependencies.
- Methods are our own, worked out from published papers. No other package's source is copied or read for it.
- Correct results come first: `test/slow.ts` is the obvious reference, and `test/cases.json` holds the cases every
  version of the package must pass (`node scripts/port-cases.mjs` writes it).
- Every figure in the README and the guides comes from `compare/figures.json`. Measure again with `pnpm bench`, on a
  quiet computer with `QUIET=1 pnpm bench`.
- Another package is compared the fastest way its documentation gives, and a test in which it wins stays in.
- Guides are in English (`docs/guides`) and Japanese (`docs/guides/ja`).

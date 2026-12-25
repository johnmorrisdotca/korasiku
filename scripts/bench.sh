#!/bin/sh
# Every benchmark, then the figures, tables and graphs made from them. One command: pnpm bench
# On a computer with nothing else running: QUIET=1 pnpm bench, so that times are not marked provisional.
# About a quarter of an hour. PARTS names the parts to run, to take them a few at a time.
set -eu
cd "$(dirname "$0")/.."
[ -d compare/node_modules ] || npm install --prefix compare --ignore-scripts
sh compare/data.sh
pnpm build
for part in ${PARTS:-behaviour size quality quality-rivals japanese speed-10 speed-1000 speed-10000 typo-10 typo-1000 typo-10000 memory figures}; do
  echo "== $part"
  case "$part" in
    speed-*) node compare/speed.mjs "${part#speed-}" > /dev/null ;;
    typo-*) node compare/typo-speed.mjs "${part#typo-}" > /dev/null ;;
    figures) node compare/figures.mjs && node scripts/tables.mjs ;;
    *) node "compare/$part.mjs" > /dev/null ;;
  esac
done

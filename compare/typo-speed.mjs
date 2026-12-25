// Time to search with typos allowed: node compare/typo-speed.mjs <terms>. Every package is given the same rule,
// that of korasiku's "auto": 1 edit from 7 characters, 2 from 10.
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { books, cities, reseed, shuffle } from "./load.mjs";
import { approxEach, korasiku, stllFuzzy } from "./rivals.mjs";

const count = Number(process.argv[2] ?? 1000);
const edits = (term) => {
  const n = term.replace(/\s/g, "").length;
  return n >= 10 ? 2 : n >= 7 ? 1 : 0;
};
reseed(11);
const all = cities();
const terms = shuffle(count <= 20000 ? all.slice(0, 20000) : all)
  .slice(0, count)
  .filter((t) => t.length <= 60);
const whole = books();
const texts = {
  sentence:
    "When the train from Londn reached Bath, Elizabeth was already thinking of Parsi, Rome and the long road home.",
  page: whole.slice(20000, 25000),
  "100 kB": whole.slice(0, 100_000),
  book: whole.slice(0, 700_000),
};
const packages = {
  korasiku: (t) => korasiku(t, { edits }),
  "@stll/fuzzy-search": (t) => stllFuzzy(t, { edits }),
  // Parts of words only: it has no option for whole words or capitals.
  "approx-string-match, one term at a time": (t) => approxEach(t, { wholeWords: false, edits }),
};
const results = { terms: terms.length, load: loadavg()[0], prepare: {}, search: {}, found: {}, errors: {} };
const searches = {};
const rate = {};
for (const [name, make] of Object.entries(packages)) {
  try {
    let best = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      searches[name] = make(terms);
      searches[name]("a");
      best = Math.min(best, performance.now() - t);
      if (best > 1000) break;
    }
    results.prepare[name] = best;
  } catch (error) {
    results.errors[name] = error.message.slice(0, 120);
  }
}
for (const [label, text] of Object.entries(texts)) {
  results.search[label] = {};
  results.found[label] = {};
  const spent = {};
  for (let round = 0; round < 5; round++) {
    for (const [name, search] of Object.entries(searches)) {
      if ((spent[name] ?? 0) > 5000) continue;
      const expected = (rate[name] ?? 0) * text.length;
      if (round === 0 && expected > 60_000) {
        spent[name] = 1e9;
        results.errors[`${name} ${label}`] = `left out: about ${Math.round(expected / 1000)} s for one search`;
        continue;
      }
      try {
        const t = performance.now();
        const got = search(text);
        const took = performance.now() - t;
        spent[name] = (spent[name] ?? 0) + took;
        results.search[label][name] = Math.min(results.search[label][name] ?? Number.POSITIVE_INFINITY, took);
        results.found[label][name] = got.length;
        if (label !== "sentence") rate[name] = results.search[label][name] / text.length;
      } catch (error) {
        results.errors[`${name} ${label}`] = error.message.slice(0, 120);
        spent[name] = 1e9;
      }
    }
  }
  console.error("searched", label);
}
results.loadAfter = loadavg()[0];
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`./results/typo-speed-${count}.json`, import.meta.url), `${JSON.stringify(results, null, 1)}\n`);
console.log(JSON.stringify(results));

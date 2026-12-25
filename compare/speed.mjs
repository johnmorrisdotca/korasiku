// Time to prepare and to search, whole words, capitals the same. Run one part at a time:
//   node compare/speed.mjs <terms> [cities|chars]     e.g. node compare/speed.mjs 1000
// Packages take turns in one process; the best of the rounds counts.
import { mkdirSync, writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import Modern from "modern-ahocorasick";
import FastModern from "modern-ahocorasick/fast";
import { parseRawPattern, RegExpMatcher, toAsciiLowerCaseTransformer } from "obscenity";
import { books, cities, reseed, shuffle } from "./load.mjs";
import {
  ahocorasick,
  highlightWords,
  korasiku,
  markjs,
  modern,
  monyone,
  regexPlain,
  regexUnicode,
  stll,
} from "./rivals.mjs";

const count = Number(process.argv[2] ?? 1000);

const WORD = /[A-Za-z0-9_\u00c0-\u024f]/;
/** The part a package without whole words leaves to the caller: check the edges, then keep the longest. */
function wholeWordsOnly(search) {
  return (text) => {
    const found = search(text).filter(
      ([s, e]) => !(s > 0 && WORD.test(text[s - 1])) && !(e < text.length && WORD.test(text[e])),
    );
    found.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    let end = 0;
    return found.filter(([s, e]) => {
      if (s < end) return false;
      end = e;
      return true;
    });
  };
}
const lowered = (Class) => (terms) => {
  const matcher = new Class(
    terms.map((t) => t.toLowerCase()),
    { boundary: "unicode" },
  );
  return (text) => matcher.search(text.toLowerCase(), { strategy: "leftmost-longest" }).map((m) => [m.start, m.end]);
};

const packages = {
  korasiku: (t) => korasiku(t, {}),
  "regex (plain)": regexPlain,
  "regex (Unicode)": regexUnicode,
  "modern-ahocorasick/text": modern,
  "modern-ahocorasick, lowered": lowered(Modern),
  "modern-ahocorasick/fast, lowered": lowered(FastModern),
  "@stll/aho-corasick": stll,
  "@monyone/aho-corasick + words": (t) => wholeWordsOnly(monyone(t, { overlap: "all" })),
  "ahocorasick + words": (t) => wholeWordsOnly(ahocorasick(t)),
  "highlight-words-core + words": (t) => wholeWordsOnly(highlightWords(t, {})),
  "mark.js (in jsdom)": (t) => markjs(t, {}),
  obscenity: (terms) => {
    const blacklistedTerms = terms.map((term, id) => ({
      id,
      pattern: parseRawPattern(`|${term.toLowerCase().replace(/[[\]?|\\]/g, "\\$&")}|`),
    }));
    const matcher = new RegExpMatcher({
      blacklistedTerms,
      blacklistMatcherTransformers: [toAsciiLowerCaseTransformer()],
    });
    return (text) => matcher.getAllMatches(text, true).map((m) => [m.startIndex, m.endIndex + 1]);
  },
};

reseed(11);
// Terms: names of places, a random choice of the whole list, so that some are large and some are small.
const all = cities();
const terms = shuffle(count <= 20000 ? all.slice(0, 20000) : all).slice(0, count);
const whole = books();
const texts = {
  sentence:
    "When the train from London reached Bath, Elizabeth was already thinking of Paris, Rome and the long road home.",
  page: whole.slice(20000, 25000),
  book: whole.slice(0, 700_000),
  "4 MB": whole.slice(0, 4_000_000),
};

const results = { terms: count, load: loadavg()[0], prepare: {}, search: {}, same: {}, errors: {} };
const searches = {};
const now = () => performance.now();

// For a shorter run: ONLY names packages and TEXTS names texts, each with commas between.
for (const name of Object.keys(packages))
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(name)) delete packages[name];
for (const label of Object.keys(texts))
  if (process.env.TEXTS && !process.env.TEXTS.split(",").includes(label)) delete texts[label];

for (const [name, make] of Object.entries(packages)) {
  let best = Number.POSITIVE_INFINITY;
  let spent = 0;
  try {
    for (let i = 0; i < 7 && (i === 0 || spent < 2000); i++) {
      const t = now();
      const search = make(terms);
      // A search of one letter, so that work put off until the first search is counted.
      search("a");
      const took = now() - t;
      spent += took;
      best = Math.min(best, took);
      searches[name] = search;
    }
    results.prepare[name] = best;
  } catch (error) {
    results.errors[name] = error.message.slice(0, 120);
  }
  console.error("prepared", name, best.toFixed(1));
}

// Time for each character in the last text searched, to leave out a search that would take minutes.
const rate = {};
for (const [label, text] of Object.entries(texts)) {
  results.search[label] = {};
  results.same[label] = {};
  const want = JSON.stringify(searches.korasiku(text));
  const dropped = new Set();
  for (const name of Object.keys(searches)) {
    const expected = (rate[name] ?? 0) * text.length;
    if (expected > 20_000) {
      dropped.add(name);
      results.errors[`${name} ${label}`] = `left out: about ${Math.round(expected / 1000)} s for one search`;
    }
  }
  const spent = {};
  for (let round = 0; round < 7; round++) {
    for (const [name, search] of Object.entries(searches)) {
      if (dropped.has(name) || (spent[name] ?? 0) > 4000) continue;
      // Short texts are searched many times in one measurement.
      const times = label === "sentence" ? 200 : label === "page" ? 20 : 1;
      try {
        let got;
        const t = now();
        for (let i = 0; i < times; i++) got = search(text);
        const total = now() - t;
        spent[name] = (spent[name] ?? 0) + total;
        const each = total / times;
        results.search[label][name] = Math.min(results.search[label][name] ?? Number.POSITIVE_INFINITY, each);
        if (round === 0) {
          const g = JSON.stringify(got);
          results.same[label][name] = g === want ? "same" : `${got.length} against ${JSON.parse(want).length}`;
        }
        if (label !== "sentence") rate[name] = each / text.length;
        if (total > 4000) dropped.add(name);
      } catch (error) {
        results.errors[`${name} ${label}`] = error.message.slice(0, 120);
        dropped.add(name);
      }
    }
  }
  console.error("searched", label);
}
results.loadAfter = loadavg()[0];
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`./results/speed-${count}.json`, import.meta.url), `${JSON.stringify(results, null, 1)}\n`);
console.log(JSON.stringify(results));

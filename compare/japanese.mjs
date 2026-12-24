// Japanese: names of cities in a novel. Run: node compare/japanese.mjs
import { writeFileSync } from "node:fs";
import { loadavg } from "node:os";
import { japaneseBook, japanesePlaces } from "./load.mjs";
import { korasiku, modern, regexPlain, stll } from "./rivals.mjs";

const terms = japanesePlaces();
const text = japaneseBook();
const out = { terms: terms.length, characters: text.length, load: loadavg()[0], packages: {} };
const options = { wholeWords: false };
const packages = { korasiku, regex: regexPlain, "modern-ahocorasick/text": modern, "@stll/aho-corasick": stll };
const searches = Object.entries(packages).map(([name, make]) => [name, make(terms, options)]);
const best = {};
const found = {};
for (let round = 0; round < 7; round++) {
  for (const [name, search] of searches) {
    const t = performance.now();
    const got = search(text);
    best[name] = Math.min(best[name] ?? Number.POSITIVE_INFINITY, performance.now() - t);
    found[name] = got.map(String);
  }
}
for (const [name] of searches) {
  out.packages[name] = {
    ms: +best[name].toFixed(2),
    matches: found[name].length,
    same: found[name].join() === found.korasiku.join(),
  };
}
writeFileSync(new URL("./results/japanese.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(JSON.stringify(out));

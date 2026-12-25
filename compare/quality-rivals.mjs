// The same misspellings and the same clean text, given to the other package that takes many terms with edits.
// Run: node compare/quality-rivals.mjs
import { writeFileSync } from "node:fs";
import { FuzzySearch } from "@stll/fuzzy-search";
import { termFinder } from "../dist/index.js";
import { book, characters, cities, misspellings } from "./load.mjs";
import { korasiku, stllFuzzy } from "./rivals.mjs";

// The rule of korasiku's "auto", given to both.
const edits = (term) => {
  const n = term.replace(/\s/g, "").length;
  return n >= 10 ? 2 : n >= 7 ? 1 : 0;
};
const packages = { korasiku, "@stll/fuzzy-search": stllFuzzy };
const out = { real: {}, clean: {} };

const pairs = misspellings();
let text = "";
const at = pairs.map(([made]) => {
  text += "They said that ";
  const start = text.length;
  text += made;
  const end = text.length;
  text += " was there.\n";
  return `${start},${end}`;
});
// A misspelling counts as found when its whole stretch is matched and the term is the word that was meant.
const terms = [...new Set(pairs.map((p) => p[1]))];
const distance = (term) => ({ pattern: term, distance: edits(term) });
const stll = new FuzzySearch(terms.map(distance), {
  metric: "damerau-levenshtein",
  caseInsensitive: true,
  wholeWords: true,
});
const searches = {
  korasiku: () =>
    termFinder(terms, { edits })
      .find(text)
      .map((m) => [`${m.start},${m.end}`, m.term]),
  "@stll/fuzzy-search": () => stll.findIter(text).map((m) => [`${m.start},${m.end}`, terms[m.pattern]]),
};
for (const [name, search] of Object.entries(searches)) {
  const spans = new Map(search());
  const right = pairs.map((p, i) => spans.get(at[i])?.toLowerCase() === p[1].toLowerCase());
  const long = right.filter((_, i) => pairs[i][1].length >= 5);
  out.real[name] = {
    found: right.filter(Boolean).length,
    of: right.length,
    long: [long.filter(Boolean).length, long.length],
  };
}

const sample = ["1342", "2600", "1184", "98"].map((id) => book(id).slice(100_000, 350_000)).join("\n");
for (const [label, terms] of [
  ["characters", characters()],
  ["1,000 largest cities", cities().slice(0, 1000)],
]) {
  out.clean[label] = {};
  for (const [name, make] of Object.entries(packages)) {
    // Without edits the two agree on what is exact, so what is left over came from edits.
    const exact = new Set(korasiku(terms, { ignoreAccents: true })(sample).map(String));
    const found = make(terms, { edits, ignoreAccents: true })(sample);
    const right = found.filter((m) => exact.has(String(m))).length;
    out.clean[label][name] = {
      matches: found.length,
      exact: right,
      wrong: found.length - right,
      shareRight: +(right / found.length).toFixed(3),
    };
  }
}
writeFileSync(new URL("./results/quality-rivals.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(JSON.stringify(out));

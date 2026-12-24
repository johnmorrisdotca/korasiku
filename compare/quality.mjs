// How often a match with typos is right, under different rules for how many edits a term may have.
// Run: node compare/quality.mjs <part>, where part is clean, planted or real.
import { mkdirSync, writeFileSync } from "node:fs";
import { termFinder } from "../dist/index.js";
import { book, characters, cities, glossary, misspellings, random, reseed, shuffle } from "./load.mjs";

const rule = (one, two) => (term) => {
  const n = term.replace(/\s/g, "").length;
  return n >= two ? 2 : n >= one ? 1 : 0;
};
const rules = {
  "1 from 4, 2 from 8": rule(4, 8),
  "1 from 5, 2 from 9": rule(5, 9),
  "1 from 6, 2 from 10": rule(6, 10),
  "1 from 8, 2 from 12": rule(8, 12),
  "1 from 5, never 2": rule(5, 999),
  "1 from 8, never 2": rule(8, 999),
};
const capital = (s) => /^\p{Lu}/u.test(s);
// Extra conditions on a match with edits, tried here to see what they are worth.
const words = (s) => s.trim().split(/\s+/).length;
const filters = {
  none: () => true,
  "capital kept": (m, text) => !capital(m.term) || capital(text.slice(m.start)),
  "first letter the same": (m, text) => text[m.start].toLowerCase() === m.term[0].toLowerCase(),
  "as many words": (m, text) => words(text.slice(m.start, m.end)) === words(m.term),
  "capital kept, as many words": (m, text) =>
    (!capital(m.term) || capital(text.slice(m.start))) && words(text.slice(m.start, m.end)) === words(m.term),
};
const lists = {
  "characters of the books": characters(),
  "1,000 largest cities": cities().slice(0, 1000),
  "10,000 largest cities": cities().slice(0, 10000),
};
const part = process.argv[2];
const out = {};
const sample = () => ["1342", "2600", "1184", "98"].map((id) => book(id).slice(100_000, 350_000)).join("\n");

function clean(label, terms, text) {
  const words = text.split(/\s+/).length;
  out[label] = { terms: terms.length, words, rules: {} };
  for (const [name, edits] of Object.entries(rules)) {
    const found = termFinder(terms, { edits, plurals: true, ignoreAccents: true, keepCapitals: false }).find(text);
    const exact = found.filter((m) => m.edits === 0).length;
    for (const [filter, keep] of Object.entries(filters)) {
      const wrong = found.filter((m) => m.edits > 0 && keep(m, text));
      const examples = {};
      for (const m of wrong) {
        const key = `${text.slice(m.start, m.end).replace(/\s+/g, " ")} ~ ${m.term}`;
        examples[key] = (examples[key] ?? 0) + 1;
      }
      out[label].rules[`${name}; ${filter}`] = {
        exact,
        wrong: wrong.length,
        wrongPer10kWords: +((wrong.length / words) * 10000).toFixed(1),
        shareRight: +(exact / (exact + wrong.length)).toFixed(3),
        examples: Object.entries(examples)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8),
      };
    }
    console.error(label, name);
  }
}

const letters = "abcdefghijklmnopqrstuvwxyz";
/** One typing mistake somewhere in the word: a letter lost, added, changed, or two swapped. */
function typo(word) {
  for (;;) {
    const i = random(word.length);
    const kind = random(4);
    const c = letters[random(26)];
    const made =
      kind === 0
        ? word.slice(0, i) + word.slice(i + 1)
        : kind === 1
          ? word.slice(0, i) + c + word.slice(i)
          : kind === 2
            ? word.slice(0, i) + c + word.slice(i + 1)
            : word.slice(0, i) + (word[i + 1] ?? "") + word[i] + word.slice(i + 2);
    // Somebody typing a name holds Shift for its first letter, whatever letter it turns out to be.
    const typed = /^[A-Z]/.test(word) ? made.charAt(0).toUpperCase() + made.slice(1) : made;
    if (typed.toLowerCase() !== word.toLowerCase() && typed.trim() === typed) return typed;
  }
}

function recall(terms, cases, options) {
  // All the sentences in one text, each with one misspelled term.
  let text = "";
  const at = cases.map(([made]) => {
    text += "They said that ";
    const start = text.length;
    text += made;
    const end = text.length;
    text += " was there.\n";
    return [start, end];
  });
  const found = termFinder(terms, options).find(text);
  const byStart = new Map();
  for (const m of found) byStart.set(m.start, m);
  return cases.map(([, term], i) => {
    const m = byStart.get(at[i][0]);
    return m !== undefined && m.end === at[i][1] && m.term.toLowerCase() === term.toLowerCase();
  });
}

const bands = [
  ["4 or fewer", 1, 4],
  ["5 to 8", 5, 8],
  ["9 or more", 9, 999],
];
function planted(label, terms, mistakes) {
  reseed(5);
  const usable = terms.filter((t) => /^[A-Za-z][A-Za-z .'-]+$/.test(t));
  const chosen = [];
  while (chosen.length < 3000) chosen.push(...shuffle(usable).slice(0, 3000 - chosen.length));
  const cases = chosen.map((term) => {
    let made = typo(term);
    if (mistakes === 2) made = typo(made);
    return [made, term];
  });
  const key = `${label}, ${mistakes} mistake(s)`;
  out[key] = {};
  for (const [name, edits] of Object.entries(rules)) {
    const found = recall(terms, cases, { edits });
    out[key][name] = Object.fromEntries(
      bands.map(([band, low, high]) => {
        const mine = found.filter((_, i) => {
          const n = chosen[i].replace(/\s/g, "").length;
          return n >= low && n <= high;
        });
        return [band, [mine.filter(Boolean).length, mine.length]];
      }),
    );
    out[key][name].all = [found.filter(Boolean).length, found.length];
  }
  console.error(key);
}

if (part === "clean") {
  const text = sample();
  for (const [label, terms] of Object.entries(lists)) clean(label, terms, text);
  const g = glossary();
  clean("Kubernetes glossary in its documentation", g.terms, g.text.slice(0, 1_000_000));
  const right = [...new Set(misspellings().map((p) => p[1].toLowerCase()))];
  clean("ordinary words (the words of the misspelling list)", right, text.slice(0, 300_000));
} else if (part === "planted") {
  for (const [label, terms] of Object.entries(lists)) for (const mistakes of [1, 2]) planted(label, terms, mistakes);
} else if (part === "real") {
  const pairs = misspellings();
  const terms = [...new Set(pairs.map((p) => p[1]))];
  for (const [name, edits] of Object.entries(rules)) {
    const found = recall(terms, pairs, { edits });
    out[name] = Object.fromEntries(
      bands.map(([band, low, high]) => {
        const mine = found.filter((_, i) => pairs[i][1].length >= low && pairs[i][1].length <= high);
        return [band, [mine.filter(Boolean).length, mine.length]];
      }),
    );
    out[name].all = [found.filter(Boolean).length, found.length];
  }
}
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`./results/quality-${part}.json`, import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
console.log(JSON.stringify(out));

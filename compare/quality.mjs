// How often misspelled terms are found, and how often a match is right, under different rules for how many edits
// a term may have. Run: node compare/quality.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { termFinder } from "../dist/index.js";
import { book, characters, cities, glossary, misspellings, random, reseed, shuffle } from "./load.mjs";

const length = (term) => term.replace(/\s/g, "").length;
const rule = (one, two) => (term) => (length(term) >= two ? 2 : length(term) >= one ? 1 : 0);
export const RULES = { auto: "auto", "from 5": rule(5, 9), "from 8": rule(8, 999) };

const pairs = misspellings();
const sample = ["1342", "2600", "1184", "98"].map((id) => book(id).slice(100_000, 350_000)).join("\n");
const g = glossary();
const lists = {
  characters: [characters(), sample],
  glossary: [g.terms, g.text.slice(0, 1_000_000)],
  words: [[...new Set(pairs.map((p) => p[1].toLowerCase()))], sample.slice(0, 300_000)],
  cities1k: [cities().slice(0, 1000), sample],
  cities10k: [cities().slice(0, 10_000), sample],
};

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

/** All the sentences in one text, each with one misspelled term. Returns, for each, whether it was found. */
function recall(terms, cases, edits) {
  let text = "";
  const at = cases.map(([made]) => {
    text += "They said that ";
    const start = text.length;
    text += made;
    const end = text.length;
    text += " was there.\n";
    return [start, end];
  });
  const byStart = new Map(
    termFinder(terms, { edits })
      .find(text)
      .map((m) => [m.start, m]),
  );
  return cases.map(([, term], i) => {
    const m = byStart.get(at[i][0]);
    return m !== undefined && m.end === at[i][1] && m.term.toLowerCase() === term.toLowerCase();
  });
}

const share = (list) => +((list.filter(Boolean).length / list.length) * 100).toFixed(1);
const out = {};
for (const [name, edits] of Object.entries(RULES)) {
  const found = recall([...new Set(pairs.map((p) => p[1]))], pairs, edits);
  // Of the misspellings of words of 5 characters or more.
  const long = found.filter((_, i) => pairs[i][1].length >= 5);
  const one = { real: { share: share(long), of: long.length }, planted: {}, right: {} };
  for (const list of ["characters", "cities1k", "cities10k"]) {
    reseed(5);
    const terms = lists[list][0];
    const usable = terms.filter((t) => /^[A-Za-z][A-Za-z .'-]+$/.test(t));
    const chosen = [];
    while (chosen.length < 3000) chosen.push(...shuffle(usable).slice(0, 3000 - chosen.length));
    const planted = recall(
      terms,
      chosen.map((term) => [typo(term), term]),
      edits,
    );
    one.planted[list] = share(planted.filter((_, i) => length(chosen[i]) >= 5));
  }
  // On clean text everything that needed an edit is counted as wrong, which is strict.
  for (const [list, [terms, text]] of Object.entries(lists)) {
    const matches = termFinder(terms, { edits, plurals: true, ignoreAccents: true }).find(text);
    const exact = matches.filter((m) => m.edits === 0).length;
    one.right[list] = +((exact / matches.length) * 100).toFixed(1);
  }
  out[name] = one;
  console.error(name, JSON.stringify(one));
}
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL("./results/quality.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);

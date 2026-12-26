// Writes test/cases.json: searches and their answers, which every version of the package, in any language, must
// give. The hand-made cases come first; the rest are random, from a fixed seed. Run after the library is built:
//   node scripts/port-cases.mjs
import { writeFileSync } from "node:fs";
import { cases as made } from "../compare/cases.mjs";
import { findTerms } from "../dist/index.js";

let seed = 11;
const random = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 2 ** 32) * n);
};
const word = (letters, max) => Array.from({ length: 1 + random(max) }, () => letters[random(letters.length)]).join("");

const alphabets = {
  small: ["a", "b", "c", " "],
  folding: [
    "a",
    "A",
    "s",
    "ß",
    "é",
    "e\u0301",
    "İ",
    "i",
    " ",
    "  ",
    "\n",
    ".",
    "'",
    "’",
    "Ｓ",
    "\u00ad",
    "\u00ad\u0300",
    "-",
    "\u2010",
  ],
  japanese: ["東", "京", "の", "ア", "メ", "ー", "ｶ", "ﾞ", "a", " ", "。", "、", "「", "」"],
  astral: ["𠮷", "野", "a", "A", " ", "😀", "👨\u200d👩\u200d👧", "🇯🇵", "\ue000", "\ufb01", "\u200d"],
  names: ["Eli", "za", "beth", "Dar", "cy", " ", " ", ".", ",", "s", "’s", "e", "quite", "Qui", "to"],
};

const written = [];
const add = (name, terms, text, options) => {
  const byte = (i) => Buffer.byteLength(text.slice(0, i));
  const character = (i) => [...text.slice(0, i)].length;
  const matches = findTerms(text, terms, options).map(({ index, start, end, edits }) => ({
    index,
    edits,
    text: text.slice(start, end),
    utf16: [start, end],
    bytes: [byte(start), byte(end)],
    characters: [character(start), character(end)],
  }));
  written.push({ name, terms, options, text, matches });
};

for (const c of made) add(`${c.group}: ${c.name}`, c.terms, c.text, c.options);
for (const mark of [
  ".",
  ",",
  "!",
  "?",
  ":",
  ";",
  ")",
  "]",
  "}",
  '"',
  "'",
  "”",
  "’",
  "»",
  "。",
  "、",
  "」",
  "』",
  "）",
]) {
  add(`auto: a misspelled name before ${mark}`, ["Elizabeth"], `Elisabeth${mark}`, { edits: "auto" });
}
for (const [term, text] of [
  ["Darcy", "Darcey"],
  ["Bingley", "Bingly"],
  ["Elizabeth", "Elisabteh"],
  ["Fitzwilliam", "Fitzwilam"],
  ["Yahoo!", "Yahooo! and Yahooo"],
  ["モーニング嬢。", "モーニング娘。の歌"],
]) {
  add(`auto: ${term}`, [term], text, { edits: "auto" });
}
const edits = [0, 0, 1, 2, "auto"];
for (const [group, letters] of Object.entries(alphabets)) {
  for (let run = 0; run < 240; run++) {
    const options = {
      wholeWords: run % 3 !== 0,
      overlap: run % 7 === 0 ? "all" : "longest",
      edits: edits[run % edits.length],
      plurals: run % 2 === 0,
      ignoreAccents: run % 4 === 0,
      ignoreCase: run % 5 !== 0,
      keepCapitals: run % 6 !== 0,
    };
    const long = options.edits === 0 ? 4 : 10;
    const terms = Array.from({ length: 1 + random(5) }, () => word(letters, long));
    let text = word(letters, 20);
    for (const t of terms) if (random(2)) text += ` ${random(2) ? t : [...t].slice(0, -1).join("")}${word(letters, 4)}`;
    add(`random ${group} ${run}`, terms, text, options);
  }
}
const found = written.filter((c) => c.matches.length > 0).length;
writeFileSync(
  new URL("../test/cases.json", import.meta.url),
  `[\n${written.map((c) => JSON.stringify(c)).join(",\n")}\n]\n`,
);
console.log(`${written.length} cases, ${found} with a match`);

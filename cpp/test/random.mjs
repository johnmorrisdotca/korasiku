// From the root, run pnpm build and node cpp/test/random.mjs with Node 26.15.1.
import { writeFileSync } from "node:fs";
import { termFinder } from "../../dist/index.js";

let seed = 20261226;
function pick(n) {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) % n;
}
const choose = (items) => items[pick(items.length)];
const alphabets = [
  ["a", "b", "c", "d", "s", "y", "A", " ", "."],
  ["a", "b", "c", "d", "e", "f"],
  ["a", "s", "ß", "é", "e\u0301", "İ", "’", "Ｘ", " ", "\u00ad", "\u00ad\u0300"],
  ["ﾊﾞ", "バ", "ー", "ｶ", "ﾞ", "カ", "猫", "の", "。", "東", " "],
  ["a", "b", "c", "😀", "🇯🇵", "👩‍💻", "𠮷", " ", "한"],
  ["a", "A", "b", "c", "s", "y", "e", "e", " ", " "],
];
const flags = ["wholeWords", "ignoreCase", "ignoreAccents", "plurals", "keepCapitals"];
const rows = [];
let matches = 0;
// A header gives the settings and terms for the next 20 texts. Each match is
// index, edits, then the start and end in bytes, UTF-16 units and code points.
for (let group = 0; group < 1000; ++group) {
  const alphabet = choose(alphabets);
  const word = (n) => Array.from({ length: n }, () => choose(alphabet));
  const terms = Array.from({ length: 1 + pick(4) }, () => word(3 + pick(8)));
  const options = { edits: choose([0, 1, 1, 2, 3, "auto"]), overlap: choose(["all", "longest"]) };
  for (const key of flags) options[key] = pick(2) === 1;
  const spellings = terms.map((term) => term.join(""));
  const finder = termFinder(spellings, options);
  const bits = flags.map((key) => Number(options[key])).join("");
  rows.push([`#${bits}`, options.overlap, options.edits, ...spellings.map((s) => JSON.stringify(s))].join("\t"));

  for (let run = 0; run < 20; ++run) {
    const part = [...choose(terms)];
    for (let i = pick(4); i > 0; --i) {
      const at = pick(part.length);
      const c = choose(alphabet);
      switch (pick(4)) {
        case 0:
          part.splice(at, 1);
          break;
        case 1:
          part.splice(at, 0, c);
          break;
        case 2:
          part[at] = c;
          break;
        default:
          if (at + 1 < part.length) [part[at], part[at + 1]] = [part[at + 1], part[at]];
      }
    }
    const prefix = choose(["", " ", word(pick(4)).join(""), `${choose(terms).join("")} `]);
    const suffix = choose(["", "s", "es", " ", word(pick(4)).join("")]);
    const text = prefix + part.join("") + suffix;
    const bytes = (i) => Buffer.byteLength(text.slice(0, i));
    const characters = (i) => [...text.slice(0, i)].length;
    const hits = finder.find(text);
    matches += hits.length;
    const answers = hits.map(({ index, edits, start, end }) =>
      [index, edits, bytes(start), bytes(end), start, end, characters(start), characters(end)].join(" "),
    );
    rows.push([JSON.stringify(text), ...answers].join("\t"));
  }
}
const output = Buffer.from(`${rows.join("\n")}\n`);
if (output.length > 1_000_000) throw new Error("Random cases exceed 1 MB");
writeFileSync(new URL("random.txt", import.meta.url), output);
console.log("20,000 inputs,", matches, "matches,", output.length, "bytes");

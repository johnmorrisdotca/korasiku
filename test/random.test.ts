import { describe, expect, it } from "vitest";
import { type FindOptions, findTerms } from "../src/index.js";
import { slowFind } from "./slow.js";

let seed = 1;
const random = (n: number) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 2 ** 32) * n);
};
const word = (letters: string[], max: number) =>
  Array.from({ length: 1 + random(max) }, () => letters[random(letters.length)]).join("");

const alphabets: Record<string, string[]> = {
  small: ["a", "b", "c", " "],
  folding: ["a", "A", "s", "ß", "é", "e\u0301", "İ", "i", " ", "  ", "\n", ".", "😀", "'", "’", "Ｓ"],
  japanese: ["東", "京", "の", "ア", "メ", "ー", "ｶ", "ﾞ", "a", " ", "。"],
  astral: ["𠮷", "野", "家", "a", "A", " ", "😀", "👨‍👩‍👧", "🇯🇵", "\ue000", "\ufb01"],
};

describe("the same matches as the obvious way", () => {
  for (const [name, letters] of Object.entries(alphabets)) {
    for (const wholeWords of [true, false]) {
      for (const overlap of ["longest", "all"] as const) {
        for (const edits of [0, 1, 2, "auto"] as const) {
          it(`${name}, wholeWords ${wholeWords}, ${overlap}, edits ${edits}`, () => {
            seed = 7;
            for (let run = 0; run < 250; run++) {
              const options: FindOptions = {
                wholeWords,
                overlap,
                edits,
                plurals: run % 2 === 0,
                ignoreAccents: run % 3 === 0,
                ignoreCase: run % 5 !== 0,
                keepCapitals: run % 4 !== 0,
              };
              const long = edits === 0 ? 4 : 11;
              const terms = Array.from({ length: 1 + random(6) }, () => word(letters, long));
              let text = word(letters, 30);
              // Some terms in the text, as they are and with a letter lost, so that there is something to find.
              for (const t of terms) if (random(2)) text += ` ${random(2) ? t : t.slice(0, -1)}${word(letters, 4)}`;
              expect(findTerms(text, terms, options), JSON.stringify({ text, terms, options })).toEqual(
                slowFind(text, terms, options),
              );
            }
          });
        }
      }
    }
  }
});

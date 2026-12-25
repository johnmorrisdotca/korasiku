import { describe, expect, it } from "vitest";
import { findTerms, termFinder } from "../src/index.js";

// Every punctuation mark and symbol of the basic plane: none may become part of a misspelled word.
// The low line is left out: it is part of a word, for exact matches too.
const MARKS = Array.from({ length: 0x10000 }, (_, c) => String.fromCharCode(c)).filter(
  (c) => /^[\p{P}\p{S}]$/u.test(c) && c !== "_",
);
const PAIRS = ['""', "''", "“”", "‘’", "()", "[]", "{}", "<>", "«»", "「」", "『』", "（）", "【】", "〈〉", "《》"];

/** What was matched, as the text itself has it, and the number of edits. */
const found = (text: string, term: string) =>
  findTerms(text, [term], { edits: 2 }).map((m) => `${text.slice(m.start, m.end)} ${m.edits}`);

describe("a misspelled word beside punctuation", () => {
  const finder = termFinder(["Elizabeth"], { edits: 2 });
  // One letter changed, one lost at the end, one lost inside, two swapped.
  const typed: [string, number][] = [
    ["Elisabeth", 1],
    ["Elizabet", 1],
    ["Elizbeth", 1],
    ["Elizabteh", 1],
  ];

  it.each(typed)("%s: the mark after or before it is not part of the match", (word, edits) => {
    expect(MARKS.length).toBeGreaterThan(1000);
    const wrong: string[] = [];
    for (const mark of MARKS) {
      for (const text of [`${word}${mark}`, `${mark}${word}`, `${mark}${word}${mark}`, `a ${word}${mark}${mark} b`]) {
        const got = finder.find(text).map((m) => `${text.slice(m.start, m.end)} ${m.edits}`);
        if (got.length !== 1 || got[0] !== `${word} ${edits}`) wrong.push(`${JSON.stringify(text)} -> ${got}`);
      }
    }
    expect(wrong.slice(0, 10)).toEqual([]);
  });

  it.each(PAIRS)("inside %s", (pair) => {
    expect(found(`${pair[0]}Elisabeth${pair[1]}`, "Elizabeth")).toEqual(["Elisabeth 1"]);
    expect(found(`${pair[0]}Elisabeth.${pair[1]} said`, "Elizabeth")).toEqual(["Elisabeth 1"]);
  });

  it.each([".", "...", "?!", "。", "、", "」。", ",\n", "\n", " —", "'s", "’s"])(
    "before %j and the end of the text",
    (end) => {
      expect(found(`Elisabeth${end}`, "Elizabeth")).toEqual(["Elisabeth 1"]);
    },
  );

  it("works in Japanese", () => {
    expect(found("彼は「とうきょうタワ」、と言った。", "とうきょうタワー")).toEqual(["とうきょうタワ 1"]);
    expect(found("東京スカイツリ。", "東京スカイツリー")).toEqual(["東京スカイツリ 1"]);
  });

  it("leaves out the next word where Japanese has no word edge", () => {
    expect(found("東京スカイツリと書く", "東京スカイツリー")).toEqual(["東京スカイツリ 1"]);
  });

  it("keeps punctuation that the term itself ends or starts with", () => {
    expect(found("We love Yahooo! today", "Yahoo!")).toEqual(["Yahooo! 1"]);
    expect(found("モーニング娘。の歌", "モーニング嬢。")).toEqual(["モーニング娘。 1"]);
    expect(found("open .gitignor, then", ".gitignore")).toEqual([".gitignor 1"]);
  });
});

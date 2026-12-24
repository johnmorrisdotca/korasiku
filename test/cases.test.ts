import { describe, expect, it } from "vitest";
// @ts-expect-error: a plain module, shared with the comparison of the packages.
import { cases } from "../compare/cases.mjs";
import { findTerms, termFinder } from "../src/index.js";

describe("what a caller would call right", () => {
  for (const c of cases) {
    it(`${c.group}: ${c.name}`, () => {
      expect(findTerms(c.text, c.terms, c.options).map((m) => [m.start, m.end])).toEqual(c.want);
    });
  }
});

describe("the finder", () => {
  it("reports the first of two terms that fold to the same", () => {
    expect(findTerms("cat", ["Cat", "cat"])).toEqual([{ term: "Cat", index: 0, start: 0, end: 3, edits: 0 }]);
  });
  it("ignores empty terms and searches more than one text", () => {
    const finder = termFinder(["", "  ", "cat"]);
    expect(finder.find("")).toEqual([]);
    expect(finder.find("cat")).toHaveLength(1);
    expect(finder.find("no")).toEqual([]);
  });
  it("takes a whole misspelled name over one of its words", () => {
    const found = findTerms("Lord Henry Wottom spoke", ["Henry", "Lord Henry Wotton"], { edits: 1 });
    expect(found).toEqual([{ term: "Lord Henry Wotton", index: 1, start: 0, end: 17, edits: 1 }]);
  });
  it("does not take a small word for a misspelled name unless asked", () => {
    expect(findTerms("quite", ["Quito"], { edits: 1 })).toEqual([]);
    expect(findTerms("quite", ["Quito"], { edits: 1, keepCapitals: false })).toHaveLength(1);
  });
  it("finds nothing with no terms", () => {
    expect(findTerms("cat", [])).toEqual([]);
  });
});

describe("a long text", () => {
  it("finds the same misspelling every time, across many thousands of characters", () => {
    const found = findTerms("Elizabteh walked. ".repeat(2000), ["Elizabeth"], { edits: 2 });
    expect(found).toHaveLength(2000);
  });
});

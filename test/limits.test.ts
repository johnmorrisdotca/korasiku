import { describe, expect, it } from "vitest";
import { findTerms, termFinder } from "../src/index.js";

describe("large and unusual inputs", () => {
  it("takes 100,000 terms", () => {
    const terms = Array.from({ length: 100_000 }, (_, i) => `name${i}x`);
    const finder = termFinder(terms);
    expect(finder.find("name0x, name99999x and name100000x").map((m) => m.index)).toEqual([0, 99999]);
  });

  it("takes a term of 100,000 characters", () => {
    const term = "ab".repeat(50_000);
    expect(findTerms(`x ${term} x`, [term])).toHaveLength(1);
    expect(findTerms(term.slice(1), [term])).toEqual([]);
  });

  it("searches a text of a million characters with many matches", () => {
    expect(findTerms("cat ".repeat(250_000), ["cat"])).toHaveLength(250_000);
  });

  it("treats the signs of regular expressions as letters", () => {
    for (const term of ["C++", "a.b", "(x)", "[y]", "$5", "a|b", "^z", "q?", "w*", "\\d", "{2}"]) {
      expect(
        findTerms(`say ${term} now`, [term]).map((m) => [m.start, m.end]),
        term,
      ).toEqual([[4, 4 + term.length]]);
    }
  });

  it("does not change the list it is given, and keeps its own", () => {
    const terms = Object.freeze(["cat"]);
    expect(termFinder(terms).find("cat")).toHaveLength(1);
    const own = ["cat"];
    const finder = termFinder(own);
    own[0] = "dog";
    expect(finder.find("cat dog").map((m) => m.term)).toEqual(["cat"]);
  });

  it("gives the same answers when a finder is used again and again", () => {
    const finder = termFinder(["Elizabeth"], { edits: 2 });
    const first = finder.find("Elisabeth and Elizabeth");
    for (let i = 0; i < 100; i++) expect(finder.find("Elisabeth and Elizabeth")).toEqual(first);
  });

  it("takes text with half characters", () => {
    expect(() => findTerms("\ud800a\udc00 cat \ud83d", ["cat"], { edits: 1 })).not.toThrow();
    expect(findTerms("\ud800 cat", ["cat"])).toHaveLength(1);
  });
});

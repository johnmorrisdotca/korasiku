import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type FindOptions, findTerms } from "../src/index.js";
import { slowFind } from "./slow.js";

interface Case {
  name: string;
  terms: string[];
  options: FindOptions;
  text: string;
  matches: { index: number; edits: number; utf16: [number, number] }[];
}

// The cases that every version of the package must pass, in any language.
const cases: Case[] = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));
const plain = (found: ReturnType<typeof findTerms>) =>
  found.map((m) => ({ index: m.index, edits: m.edits, utf16: [m.start, m.end] }));

describe("test/cases.json", () => {
  it("has at least 1,000 cases", () => {
    expect(cases.length).toBeGreaterThan(1000);
  });
  it("is what the package gives, and what the obvious way gives", () => {
    for (const c of cases) {
      const want = c.matches.map(({ index, edits, utf16 }) => ({ index, edits, utf16 }));
      expect(plain(findTerms(c.text, c.terms, c.options)), c.name).toEqual(want);
      expect(plain(slowFind(c.text, c.terms, c.options)), c.name).toEqual(want);
    }
  });
});

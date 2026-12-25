import { describe, expect, it } from "vitest";
import { type FindOptions, findTerms, type TermMatch, termFinder } from "../src/index.js";
import { MIXED, source } from "./inputs.js";
import { slowFind } from "./slow.js";

// Each property is tried on 1,500 different lists and texts.
const RUNS = 1500;
const EDITS = [0, 0, 1, 2, "auto"] as const;

function each(
  seed: number,
  check: (input: { terms: string[]; text: string }, options: FindOptions, run: number) => void,
  letters: readonly string[] = MIXED,
): void {
  const { search } = source(seed);
  const seen = new Set<string>();
  for (let run = 0; run < RUNS; run++) {
    const edits = EDITS[run % EDITS.length] as FindOptions["edits"];
    const input = search(letters, edits === 0 ? 5 : 11);
    seen.add(JSON.stringify(input));
    check(input, { edits, overlap: run % 7 === 0 ? "all" : "longest", wholeWords: run % 3 !== 0 }, run);
  }
  expect(seen.size).toBeGreaterThan(1000);
}

const spans = (found: TermMatch[]) => found.map((m) => [m.index, m.start, m.end, m.edits]);

describe("on any list and text", () => {
  it("gives what the obvious way gives", () => {
    each(101, ({ terms, text }, options) => {
      expect(findTerms(text, terms, options), JSON.stringify({ terms, text, options })).toEqual(
        slowFind(text, terms, options),
      );
    });
  });

  it("gives offsets inside the text, in order, and the term it names", () => {
    each(102, ({ terms, text }, options) => {
      let last = 0;
      for (const m of findTerms(text, terms, options)) {
        expect(m.start).toBeGreaterThanOrEqual(last);
        expect(m.end).toBeGreaterThan(m.start);
        expect(m.end).toBeLessThanOrEqual(text.length);
        expect(m.term).toBe(terms[m.index]);
        last = m.start;
      }
    });
  });

  it("never gives matches that overlap, unless asked for all", () => {
    each(103, ({ terms, text }, options) => {
      const found = findTerms(text, terms, { ...options, overlap: "longest" });
      for (let i = 1; i < found.length; i++) {
        expect((found[i] as TermMatch).start).toBeGreaterThanOrEqual((found[i - 1] as TermMatch).end);
      }
    });
  });

  it("cuts the text into parts that put it back together", () => {
    each(104, ({ terms, text }, options) => {
      const finder = termFinder(terms, options);
      const parts = finder.parts(text);
      expect(parts.map((p) => p.text).join("")).toBe(text);
      expect(parts.reduce((n, p) => n + p.matches.length, 0)).toBe(finder.find(text).length);
      for (const p of parts) expect(text.slice(p.start, p.end)).toBe(p.text);
    });
  });

  it("replaces each match by itself without changing the text", () => {
    each(105, ({ terms, text }, options) => {
      expect(termFinder(terms, options).replace(text, (_match, matched) => matched)).toBe(text);
    });
  });

  it("writes HTML that reads back as the text", () => {
    each(106, ({ terms, text }, options) => {
      const read = termFinder(terms, options)
        .highlight(text)
        .replace(/<\/?mark>/g, "")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&");
      expect(read).toBe(text);
    });
  });

  it("finds the same in capital and in small letters", () => {
    // Letters whose capitals are one letter each, so that offsets can be compared.
    const letters = ["a", "b", "c", "é", "ñ", "д", "λ", " ", ".", "1"];
    each(
      107,
      ({ terms, text }, options) => {
        const given = { ...options, keepCapitals: false };
        expect(spans(findTerms(text.toUpperCase(), terms, given))).toEqual(spans(findTerms(text, terms, given)));
      },
      letters,
    );
  });

  it("finds the same when a space is a line break", () => {
    each(108, ({ terms, text }, options) => {
      expect(spans(findTerms(text.replaceAll(" ", "\n"), terms, options))).toEqual(
        spans(findTerms(text, terms, options)),
      );
    });
  });

  it("finds every term that is put between full stops, exactly", () => {
    const { random, word } = source(109);
    for (let run = 0; run < RUNS; run++) {
      const terms = [...new Set(Array.from({ length: 1 + random(20) }, () => word("abcdefgh".split(""), 7)))];
      const text = `. ${terms.join(" . ")} .`;
      expect(findTerms(text, terms).map((m) => m.term)).toEqual(terms);
    }
  });
});

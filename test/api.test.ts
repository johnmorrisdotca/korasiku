import { describe, expect, it } from "vitest";
import { findTerms, termFinder } from "../src/index.js";

describe("parts, replace and highlight", () => {
  const finder = termFinder(["cat", "New York"]);

  it("cuts a text into matches and the rest", () => {
    expect(finder.parts("a cat in new\nyork!").map((p) => [p.text, p.start, p.matches.map((m) => m.term)])).toEqual([
      ["a ", 0, []],
      ["cat", 2, ["cat"]],
      [" in ", 5, []],
      ["new\nyork", 9, ["New York"]],
      ["!", 17, []],
    ]);
    expect(finder.parts("")).toEqual([]);
  });

  it("puts matches that overlap into one part", () => {
    const all = termFinder(["New York", "York City"], { overlap: "all" });
    expect(all.parts("New York City").map((p) => [p.text, p.matches.length])).toEqual([["New York City", 2]]);
    expect(all.replace("New York City", "x")).toBe("x City");
  });

  it("replaces with a string or a function", () => {
    expect(finder.replace("cat, cat", "dog")).toBe("dog, dog");
    expect(finder.replace("CAT in new york", (m, matched) => `[${matched}=${m.term}]`)).toBe(
      "[CAT=cat] in [new york=New York]",
    );
  });

  it("writes escaped HTML", () => {
    expect(finder.highlight("<b a=\"1\">cat</b> & 'x'")).toBe(
      "&lt;b a=&quot;1&quot;&gt;<mark>cat</mark>&lt;/b&gt; &amp; &#39;x&#39;",
    );
    expect(finder.highlight("cat", { tag: "a", className: "t", attributes: (m) => ({ href: `#"${m.index}` }) })).toBe(
      '<a class="t" href="#&quot;0">cat</a>',
    );
  });

  it("refuses a name that would break the HTML", () => {
    expect(() => finder.highlight("cat", { tag: "a onclick=x" })).toThrow(TypeError);
    expect(() => finder.highlight("cat", { attributes: () => ({ "a>": "1" }) })).toThrow(TypeError);
  });
});

describe("wrong calls", () => {
  const wrong = (call: () => unknown) => expect(call).toThrow(/^korasiku: /);

  it("are refused with the package's own words", () => {
    wrong(() => termFinder("cat" as never));
    wrong(() => termFinder(["cat", 1 as never]));
    wrong(() => termFinder(["cat"], { edits: -1 }));
    wrong(() => termFinder(["cat"], { edits: Number.NaN }));
    wrong(() => termFinder(["cat"], { edits: "1" as never }));
    wrong(() => termFinder(["cat"], { edits: () => undefined as never }));
    wrong(() => termFinder(["cat"], { overlap: "none" as never }));
    wrong(() => findTerms(null as never, ["cat"]));
  });
});

describe("the typo setting", () => {
  it("is off unless asked for", () => {
    expect(findTerms("Elisabeth", ["Elizabeth"])).toEqual([]);
  });

  it('with "auto" gives no edit under 7 characters, one from 7 and two from 10', () => {
    const count = (text: string, term: string) => findTerms(text, [term], { edits: "auto" })[0]?.edits;
    expect(count("Darcey", "Darcy")).toBeUndefined();
    expect(count("Bingly", "Bingley")).toBe(1);
    expect(count("Elisabteh", "Elizabeth")).toBeUndefined();
    expect(count("Fitzwiliam", "Fitzwilliam")).toBe(1);
    expect(count("Fitzwilam", "Fitzwilliam")).toBe(2);
  });
});

describe("a soft hyphen", () => {
  it("is inside a word, so a term is not found in half of one", () => {
    expect(findTerms("cat\u00adfish", ["cat", "fish"])).toEqual([]);
    expect(findTerms("cat\u00adfish", ["catfish"])).toHaveLength(1);
    expect(findTerms("a cat\u00ad.", ["cat"])).toHaveLength(1);
  });
});

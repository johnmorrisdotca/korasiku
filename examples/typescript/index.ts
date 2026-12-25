import {
  type FindOptions,
  findTerms,
  type HighlightOptions,
  type TermFinder,
  type TermMatch,
  type TextPart,
  termFinder,
} from "@johnmorrisdotca/korasiku";

const options: FindOptions = { edits: (term) => (term.length >= 8 ? 1 : 0), overlap: "all", plurals: true };
const finder: TermFinder = termFinder(["Service"], options);
const matches: TermMatch[] = finder.find("Two services.");
const parts: TextPart[] = finder.parts("Two services.");
const how: HighlightOptions = { tag: "a", attributes: (match) => ({ href: `#${match.index}` }) };
const html: string = finder.highlight("Two services.", how);
const one: TermMatch[] = findTerms("cat", ["cat"]);

export { html, matches, one, parts };

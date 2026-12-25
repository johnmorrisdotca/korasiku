/**
 * One place in a text where a term appears.
 *
 * @example
 * ```ts
 * import { findTerms, type TermMatch } from "@johnmorrisdotca/korasiku";
 *
 * const found: TermMatch[] = findTerms("a cat", ["cat"]);
 * console.log(found);
 * // [ { term: 'cat', index: 0, start: 2, end: 5, edits: 0 } ]
 * ```
 */
export interface TermMatch {
  /** The term as given in the list. */
  term: string;
  /** Its position in the list. */
  index: number;
  /** Where the match starts in the text, as `String.prototype.slice` counts. */
  start: number;
  /** Where the match ends: the text of the match is `text.slice(start, end)`. */
  end: number;
  /** How many characters were added, removed, replaced or swapped with a neighbour. 0 is exact. */
  edits: number;
}

/**
 * How terms are compared with the text.
 *
 * @example
 * ```ts
 * import { type FindOptions, findTerms } from "@johnmorrisdotca/korasiku";
 *
 * const options: FindOptions = { ignoreAccents: true, plurals: true };
 * console.log(findTerms("two cafés", ["cafe"], options).length);
 * // 1
 * ```
 */
export interface FindOptions {
  /** Match only whole words. Text in Japanese, Chinese or Thai needs no spaces around a match. Default `true`. */
  wholeWords?: boolean;
  /** Treat capital and small letters as the same. Default `true`. */
  ignoreCase?: boolean;
  /** Treat letters with and without accents as the same. Default `false`. */
  ignoreAccents?: boolean;
  /** Also match a term followed by the English plural endings. Default `false`. */
  plurals?: boolean;
  /** `"longest"` gives matches that do not overlap: exact ones first, then the earliest and longest. `"all"` gives every match. Default `"longest"`. */
  overlap?: "longest" | "all";
  /**
   * How many typing mistakes a match may have: a number, `"auto"` (none for terms under 7 characters, one
   * from 7, two from 10), or a function of the term. Never half the term or more; accents and kana voicing marks add nothing to its length. Default 0.
   */
  edits?: number | "auto" | ((term: string) => number);
  /**
   * A term that begins with a capital letter does not match, with edits, a word that begins with a small one:
   * "Quito" is not a misspelling of "quite". Exact matches are not affected. Default `true`.
   */
  keepCapitals?: boolean;
}

/**
 * A stretch of a text: either a match or the text between matches.
 *
 * @example
 * ```ts
 * import { termFinder, type TextPart } from "@johnmorrisdotca/korasiku";
 *
 * const parts: TextPart[] = termFinder(["cat"]).parts("a cat");
 * console.log(parts.map((part) => part.text));
 * // [ 'a ', 'cat' ]
 * ```
 */
export interface TextPart {
  text: string;
  start: number;
  end: number;
  /** The matches in this stretch: none between matches, and more than one only where matches overlap. */
  matches: TermMatch[];
}

/**
 * How matches are marked in HTML.
 *
 * @example
 * ```ts
 * import { type HighlightOptions, termFinder } from "@johnmorrisdotca/korasiku";
 *
 * const options: HighlightOptions = { tag: "b", className: "term" };
 * console.log(termFinder(["cat"]).highlight("a cat", options));
 * // a <b class="term">cat</b>
 * ```
 */
export interface HighlightOptions {
  /** The element around a match. Default `"mark"`. */
  tag?: string;
  /** The element's class. */
  className?: string;
  /** More attributes, worked out from the first match in the stretch. Values are escaped. */
  attributes?: (match: TermMatch) => Record<string, string>;
}

/**
 * A list of terms made ready for searching many texts.
 *
 * @example
 * ```ts
 * import { type TermFinder, termFinder } from "@johnmorrisdotca/korasiku";
 *
 * const finder: TermFinder = termFinder(["NYC"]);
 * console.log(finder.replace("nyc!", (match) => match.term));
 * // NYC!
 * ```
 */
export interface TermFinder {
  /**
   * Finds the terms in a text, in the order in which they appear.
   *
   * @example
   * termFinder(["New York"]).find("new\nyork!") // [{ term: "New York", index: 0, start: 0, end: 8, edits: 0 }]
   */
  find(text: string): TermMatch[];
  /**
   * Cuts the whole text into matches and the text between them, for drawing highlights in any framework.
   *
   * @example
   * termFinder(["cat"]).parts("a cat").map((part) => [part.text, part.matches.length]) // [["a ", 0], ["cat", 1]]
   */
  parts(text: string): TextPart[];
  /**
   * Replaces each match. Of matches that overlap, the first is replaced.
   *
   * @example
   * termFinder(["NYC"]).replace("nyc!", (match) => match.term) // "NYC!"
   */
  replace(text: string, by: string | ((match: TermMatch, matched: string) => string)): string;
  /**
   * The text as HTML, escaped, with each match in a `<mark>` element.
   *
   * @example
   * termFinder(["cat"]).highlight("a <cat>") // "a &lt;<mark>cat</mark>&gt;"
   */
  highlight(text: string, options?: HighlightOptions): string;
}

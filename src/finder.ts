import { choose } from "./choose.js";
import { exactSearch } from "./exact.js";
import type { FoldOptions } from "./fold.js";
import { prepare } from "./list.js";
import { nearSearch } from "./near.js";
import { replaceMatches, toHtml, toParts } from "./output.js";
import type { FindOptions, TermFinder, TermMatch } from "./types.js";

function check(terms: readonly string[], options: FindOptions): void {
  if (!Array.isArray(terms)) throw new TypeError("korasiku: the terms are not an array");
  for (let i = 0; i < terms.length; i++) {
    if (typeof terms[i] !== "string") throw new TypeError(`korasiku: term ${i} is not a string`);
  }
  const { edits, overlap } = options;
  if (edits !== undefined && edits !== "auto" && typeof edits !== "function") {
    if (typeof edits !== "number" || !(edits >= 0)) {
      throw new TypeError('korasiku: edits is a number of 0 or more, "auto" or a function');
    }
  }
  if (overlap !== undefined && overlap !== "longest" && overlap !== "all") {
    throw new TypeError('korasiku: overlap is "longest" or "all"');
  }
}

/**
 * Makes a list of terms ready, to search as many texts as you like.
 *
 * @param terms - The names or terms to look for.
 * @param options - How they are compared with the text.
 * @returns A finder with `find`, `parts`, `replace` and `highlight`.
 * @throws {TypeError} When a term is not a string or a setting is not one it knows.
 *
 * @example
 * ```ts
 * import { termFinder } from "@johnmorrisdotca/korasiku";
 *
 * const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
 * console.log(finder.find("Elisabeth bowed to Darcy.").map((match) => match.term));
 * // [ 'Elizabeth', 'Darcy' ]
 * ```
 */
export function termFinder(terms: readonly string[], options: FindOptions = {}): TermFinder {
  check(terms, options);
  const given = [...terms];
  const fold: FoldOptions = { ignoreCase: options.ignoreCase ?? true, ignoreAccents: options.ignoreAccents ?? false };
  const wholeWords = options.wholeWords ?? true;
  const all = options.overlap === "all";
  const list = prepare(given, options, fold);
  const exact = exactSearch(list, fold, wholeWords);
  const near = list.pieces ? nearSearch(list, fold, wholeWords) : undefined;

  const find = (text: string): TermMatch[] => {
    if (typeof text !== "string") throw new TypeError("korasiku: the text is not a string");
    const candidates = exact(text);
    if (near) for (const c of near(text)) candidates.push(c);
    return choose(candidates, all).map((c) => ({
      term: given[c.term] as string,
      index: c.term,
      start: c.from,
      end: c.to,
      edits: c.edits,
    }));
  };
  const parts = (text: string) => toParts(text, find(text));

  return {
    find,
    parts,
    replace: (text, by) => replaceMatches(text, find(text), by),
    highlight: (text, how) => toHtml(parts(text), how),
  };
}

/**
 * Finds every place in a text where one of the terms appears. To search many texts for the same terms,
 * use {@link termFinder}.
 *
 * @param text - The text to search.
 * @param terms - The names or terms to look for.
 * @param options - How they are compared with the text.
 * @returns The matches, in the order in which they appear.
 *
 * @example
 * ```ts
 * import { findTerms } from "@johnmorrisdotca/korasiku";
 *
 * console.log(findTerms("Straße in İstanbul", ["strasse"]));
 * // [ { term: 'strasse', index: 0, start: 0, end: 6, edits: 0 } ]
 * ```
 */
export function findTerms(text: string, terms: readonly string[], options?: FindOptions): TermMatch[] {
  return termFinder(terms, options).find(text);
}

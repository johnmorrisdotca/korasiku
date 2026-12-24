// Every package, set up the way its documentation gives for the job asked. A search returns [start, end] pairs.
// An option a package does not have is left out, and the case counts if the result happens to be right.
// `null`: the package cannot be asked at all, such as for every overlapping match.

import { createRequire } from "node:module";
import { AhoCorasick as Monyone } from "@monyone/aho-corasick/fast";
import { AhoCorasick as MonyoneGreedy } from "@monyone/aho-corasick/greedy";
import { AhoCorasick as Stll } from "@stll/aho-corasick";
import { FuzzySearch } from "@stll/fuzzy-search";
import Ahocorasick from "ahocorasick";
import approx from "approx-string-match";
import { findAll } from "highlight-words-core";
import { JSDOM } from "jsdom";
import Modern from "modern-ahocorasick";
import ModernText from "modern-ahocorasick/text";
import { parseRawPattern, RegExpMatcher, toAsciiLowerCaseTransformer } from "obscenity";
import { termFinder } from "../dist/index.js";

const approxSearch = approx.default ?? approx;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const longestFirst = (terms) => [...terms].sort((a, b) => b.length - a.length);

function regexSearch(source, flags) {
  const re = new RegExp(source, flags);
  return (text) => {
    const out = [];
    re.lastIndex = 0;
    for (let m = re.exec(text); m !== null; m = re.exec(text)) out.push([m.index, m.index + m[0].length]);
    return out;
  };
}

/** One big regular expression as most people write it: escaped, longest first, \b for whole words. */
export function regexPlain(terms, { wholeWords = true, overlap } = {}) {
  if (overlap === "all") return null;
  const body = longestFirst(terms).map(escapeRegex).join("|");
  return regexSearch(wholeWords ? `\\b(?:${body})\\b` : body, "gi");
}

/** The same, with care: Unicode word edges. */
export function regexUnicode(terms, { wholeWords = true, overlap } = {}) {
  if (overlap === "all") return null;
  const body = `(?:${longestFirst(terms).map(escapeRegex).join("|")})`;
  return regexSearch(wholeWords ? `(?<![\\p{L}\\p{N}\\p{M}_])${body}(?![\\p{L}\\p{N}\\p{M}_])` : body, "giu");
}

export function modern(terms, { wholeWords = true, overlap } = {}) {
  const matcher = new ModernText(terms, { normalization: "NFC", caseFold: true });
  const options = { strategy: overlap === "all" ? "all" : "leftmost-longest", wholeWord: wholeWords };
  return (text) => matcher.search(text, options).map((m) => [m.start, m.end]);
}

/** modern-ahocorasick without folding or word edges: its fastest way, for text already in the right case. */
export function modernPlain(terms) {
  const matcher = new Modern(terms);
  return (text) => matcher.search(text, { strategy: "leftmost-longest" }).map((m) => [m.start, m.end]);
}

export function stll(terms, { wholeWords = true, overlap } = {}) {
  const matcher = new Stll(terms, { caseInsensitive: true, wholeWords, matchKind: "leftmost-longest" });
  return overlap === "all"
    ? (text) => matcher.findOverlappingIter(text).map((m) => [m.start, m.end])
    : (text) => matcher.findIter(text).map((m) => [m.start, m.end]);
}

// The next two have no option for capitals, so both sides are lowered, and none for whole words.
export function monyone(terms, { overlap } = {}) {
  const Class = overlap === "all" ? Monyone : MonyoneGreedy;
  const matcher = new Class(terms.map((t) => t.toLowerCase()));
  return (text) => matcher.matchInText(text.toLowerCase()).map((m) => [m.begin, m.end]);
}

export function ahocorasick(terms) {
  const matcher = new (Ahocorasick.default ?? Ahocorasick)(terms.map((t) => t.toLowerCase()));
  return (text) =>
    matcher.search(text.toLowerCase()).flatMap(([end, found]) => found.map((t) => [end + 1 - t.length, end + 1]));
}

export function highlightWords(terms, { overlap, ignoreAccents } = {}) {
  if (overlap === "all") return null;
  const sanitize = ignoreAccents ? (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : undefined;
  return (text) =>
    findAll({ searchWords: terms, textToHighlight: text, autoEscape: true, sanitize })
      .filter((c) => c.highlight)
      .map((c) => [c.start, c.end]);
}

export function obscenity(terms, { wholeWords = true } = {}) {
  const blacklistedTerms = terms.map((term, id) => {
    const body = term.toLowerCase().replace(/[[\]?|\\]/g, "\\$&");
    return { id, pattern: parseRawPattern(wholeWords ? `|${body}|` : body) };
  });
  const matcher = new RegExpMatcher({
    blacklistedTerms,
    blacklistMatcherTransformers: [toAsciiLowerCaseTransformer()],
  });
  return (text) => matcher.getAllMatches(text, true).map((m) => [m.startIndex, m.endIndex + 1]);
}

/** mark.js marks the nodes of a page, so it gets one, and the offsets are read back from the marks. */
export function markjs(terms, { wholeWords = true, overlap, ignoreAccents = false } = {}) {
  if (overlap === "all") return null;
  const { window } = new JSDOM("<!doctype html><p></p>");
  globalThis.window = window;
  globalThis.document = window.document;
  for (const k of ["NodeFilter", "NodeList", "HTMLElement", "Node"]) globalThis[k] = window[k];
  return (text) => {
    const Mark = require("mark.js");
    const p = window.document.querySelector("p");
    p.textContent = text;
    const limiters = [..."!@#$%^&*()-_=+[]{}\\|;:'\",.<>/?~`", "’", "。", "、"];
    new Mark(p).mark(longestFirst(terms), {
      separateWordSearch: false,
      diacritics: ignoreAccents,
      accuracy: wholeWords ? { value: "exactly", limiters } : "partially",
    });
    const out = [];
    let offset = 0;
    for (const node of p.childNodes) {
      const length = node.textContent.length;
      if (node.nodeName === "MARK") out.push([offset, offset + length]);
      offset += length;
    }
    return out;
  };
}

export function stllFuzzy(terms, { wholeWords = true, overlap, ignoreAccents = false, edits = 0 } = {}) {
  if (overlap === "all") return null;
  const matcher = new FuzzySearch(
    terms.map((pattern) => ({ pattern, distance: typeof edits === "function" ? edits(pattern) : edits })),
    { metric: "damerau-levenshtein", caseInsensitive: true, wholeWords, normalizeDiacritics: ignoreAccents },
  );
  return (text) => matcher.findIter(text).map((m) => [m.start, m.end]);
}

/** approx-string-match takes one pattern at a time, and has no options: the text and terms are lowered. */
export function approxEach(terms, { wholeWords = true, edits = 0 } = {}) {
  if (wholeWords) return null;
  const lower = terms.map((t) => t.toLowerCase());
  return (text) => {
    const t = text.toLowerCase();
    return lower.flatMap((term) =>
      approxSearch(t, term, typeof edits === "function" ? edits(term) : edits).map((m) => [m.start, m.end]),
    );
  };
}

export function corassic(terms, options) {
  const finder = termFinder(terms, options);
  return (text) => finder.find(text).map((m) => [m.start, m.end]);
}

const require = createRequire(import.meta.url);

export const rivals = {
  corassic,
  "regex (plain)": regexPlain,
  "regex (Unicode)": regexUnicode,
  "modern-ahocorasick": modern,
  "@stll/aho-corasick": stll,
  "@stll/fuzzy-search": stllFuzzy,
  "@monyone/aho-corasick": monyone,
  ahocorasick,
  "highlight-words-core": highlightWords,
  obscenity,
  "mark.js": markjs,
};

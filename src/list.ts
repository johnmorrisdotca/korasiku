import { type FoldOptions, foldTerm } from "./fold.js";
import { isLetter } from "./letters.js";
import { buildTrie, byCodePoints, type Trie } from "./trie.js";
import type { FindOptions } from "./types.js";

/** A part of a term that must be in the text, unchanged, near any match of that term. */
export interface Piece {
  term: number;
  offset: number;
}

/** A list of terms, folded and built into machines. */
export interface TermList {
  terms: readonly string[];
  /** The folded form of each term. */
  forms: number[][];
  /** For each term, whether a match with edits must not start in a small letter. */
  capital: boolean[];
  /** For each term, how many edits it may have. */
  limits: Int32Array;
  /** Whether the folded form starts and ends with a letter, a digit or a mark. */
  startsWithLetter: Uint8Array;
  endsWithLetter: Uint8Array;
  /** Whole terms and their plural forms, with the term that each one stands for. */
  exact: Trie;
  owners: Int32Array;
  longest: number;
  /** The pieces of the terms that may have edits, or undefined when there are none. */
  pieces: Trie | undefined;
  pieceOwners: Piece[][];
}

/** `"auto"`: none under 7 characters, one from 7, two from 10. */
export const autoEdits = (length: number): number => (length < 7 ? 0 : length < 10 ? 1 : 2);

// Marks, and the vowel and end of a Korean syllable written apart, are not characters of their own.
const ADDED = /[\p{M}\u1160-\u11ff]/u;

function allowed(option: NonNullable<FindOptions["edits"]>, term: string, form: number[]): number {
  const characters = form.filter((c) => !ADDED.test(String.fromCodePoint(c)));
  const wanted =
    typeof option === "number"
      ? option
      : option === "auto"
        ? autoEdits(characters.filter((c) => c !== 32).length)
        : option(term);
  if (typeof wanted !== "number" || Number.isNaN(wanted)) {
    throw new TypeError(`korasiku: the edits of the term ${JSON.stringify(term)} are not a number`);
  }
  return Math.max(0, Math.min(Math.floor(wanted), Math.ceil(characters.length / 2) - 1));
}

// An accent on the last letter is a mark after it.
const ENDS_IN_LETTER = /[a-z]\p{M}*$/u;
const ENDS_IN_CONSONANT_Y = /[^aeiou\p{M}]y$/u;

/** The English plural forms of a folded term. */
function plurals(form: string): string[] {
  if (!ENDS_IN_LETTER.test(form)) return [];
  const forms = [`${form}s`, `${form}es`];
  if (ENDS_IN_CONSONANT_Y.test(form)) forms.push(`${form.slice(0, -1)}ies`);
  return forms;
}

/** The pieces of a term: one more than its edits, and the same with a letter swapped across a cut. */
function cut(form: number[], k: number, add: (piece: number[], offset: number) => void): void {
  const cuts: number[] = [];
  for (let i = 0; i <= k + 1; i++) cuts.push(Math.round((i * form.length) / (k + 1)));
  for (let i = 0; i <= k; i++) {
    const from = cuts[i] as number;
    const to = cuts[i + 1] as number;
    const own = form.slice(from, to);
    const left = i > 0 ? (form[from - 1] as number) : undefined;
    const right = i < k ? (form[to] as number) : undefined;
    add(own, from);
    if (left !== undefined) add([left, ...own.slice(1)], from);
    if (right !== undefined) add([...own.slice(0, -1), right], from);
    if (left !== undefined && right !== undefined && own.length > 1) add([left, ...own.slice(1, -1), right], from);
  }
}

const text = (form: number[]): string => String.fromCodePoint(...form);
const points = (s: string): number[] => Array.from(s, (c) => c.codePointAt(0) as number);

/** Folds the terms and builds what the search needs. */
export function prepare(terms: readonly string[], options: FindOptions, fold: FoldOptions): TermList {
  const edits = options.edits ?? 0;
  const keepCapitals = options.keepCapitals ?? true;
  const forms = terms.map((term) => foldTerm(term, fold));
  const limits = new Int32Array(terms.length);
  // The first term with a given folded form is the one reported.
  const exact = new Map<string, { term: number; form: number[] }>();
  forms.forEach((form, term) => {
    const key = text(form);
    if (key && !exact.has(key)) exact.set(key, { term, form });
  });
  const partial = new Map<string, { form: number[]; at: Piece[] }>();
  for (const [, { term, form }] of exact) {
    const k = allowed(edits, terms[term] as string, form);
    limits[term] = k;
    if (k === 0) continue;
    cut(form, k, (piece, offset) => {
      const key = text(piece);
      let found = partial.get(key);
      if (!found) {
        found = { form: piece, at: [] };
        partial.set(key, found);
      }
      // One term's pieces are added together, so only the end of the list can hold this one already.
      for (let i = found.at.length - 1; i >= 0 && (found.at[i] as Piece).term === term; i--) {
        if ((found.at[i] as Piece).offset === offset) return;
      }
      found.at.push({ term, offset });
    });
  }
  if (options.plurals) {
    for (const [key, { term }] of [...exact]) {
      for (const more of plurals(key)) if (!exact.has(more)) exact.set(more, { term, form: points(more) });
    }
  }
  const patterns = [...exact.values()].sort((a, b) => byCodePoints(a.form, b.form));
  const pieces = [...partial.values()].sort((a, b) => byCodePoints(a.form, b.form));
  let longest = 0;
  for (const p of patterns) longest = Math.max(longest, p.form.length);
  return {
    terms,
    forms,
    capital: terms.map((term) => keepCapitals && /^\s*\p{Lu}/u.test(term)),
    limits,
    startsWithLetter: Uint8Array.from(forms, (f) => (f.length > 0 && isLetter(f[0] as number) ? 1 : 0)),
    endsWithLetter: Uint8Array.from(forms, (f) => (f.length > 0 && isLetter(f.at(-1) as number) ? 1 : 0)),
    exact: buildTrie(patterns.map((p) => p.form)),
    owners: Int32Array.from(patterns, (p) => p.term),
    longest,
    pieces: pieces.length > 0 ? buildTrie(pieces.map((p) => p.form)) : undefined,
    pieceOwners: pieces.map((p) => p.at),
  };
}

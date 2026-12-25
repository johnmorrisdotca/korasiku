import { isWordEdge } from "./boundary.js";
import { asciiTable, type Folded, type FoldOptions, foldAt, foldTerm, foldText, spacesEnd } from "./fold.js";
import { buildTrie, scan, step, type Trie } from "./trie.js";

/** One place in a text where a term appears. */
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

/** How terms are compared with the text. */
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
   * How many typing mistakes a match may have: a number, `"auto"` (none below 5 characters, one below 9,
   * two from 9), or a function of the term. Never half the term or more. Default 0.
   */
  edits?: number | "auto" | ((term: string) => number);
  /**
   * A term that begins with a capital letter does not match, with edits, a word that begins with a small one:
   * "Quito" is not a misspelling of "quite". Exact matches are not affected. Default `true`.
   */
  keepCapitals?: boolean;
}

/** A list of terms made ready for searching many texts. */
export interface TermFinder {
  /**
   * Finds the terms in a text, in the order in which they appear.
   *
   * @example
   * termFinder(["New York"]).find("new\nyork!") // [{ term: "New York", index: 0, start: 0, end: 8, edits: 0 }]
   */
  find(text: string): TermMatch[];
}

interface Candidate {
  term: number;
  from: number;
  to: number;
  edits: number;
  /** 1 for a match that is chosen only where no match ranked 0 is. */
  late?: number;
  /** For a match with edits, how many folded units it covers. */
  length?: number;
  /** For a match with edits, how many of its two ends differ from the term's. */
  ends?: number;
}

/** A part of a term that must be in the text, unchanged, near any match of that term. */
interface Piece {
  term: number;
  offset: number;
}

const autoEdits = (length: number): number => (length < 5 ? 0 : length < 9 ? 1 : 2);

function allowed(option: NonNullable<FindOptions["edits"]>, term: string, folded: string): number {
  const wanted =
    typeof option === "number"
      ? option
      : option === "auto"
        ? autoEdits(folded.replaceAll(" ", "").length)
        : option(term);
  return Math.max(0, Math.min(Math.floor(wanted), Math.ceil(folded.length / 2) - 1));
}

function plural(folded: string): string[] {
  if (!/[a-z]$/.test(folded)) return [];
  const forms = [`${folded}s`, `${folded}es`];
  if (/[^aeiou]y$/.test(folded)) forms.push(`${folded.slice(0, -1)}ies`);
  return forms;
}

/** The pieces of a term: one more than its edits, and the same with a letter swapped across a cut. */
function pieces(folded: string, k: number, add: (piece: string, offset: number) => void): void {
  const cuts: number[] = [];
  for (let i = 0; i <= k + 1; i++) cuts.push(Math.round((i * folded.length) / (k + 1)));
  for (let i = 0; i <= k; i++) {
    const from = cuts[i] as number;
    const to = cuts[i + 1] as number;
    const own = folded.slice(from, to);
    const left = i > 0 ? (folded[from - 1] as string) : "";
    const right = i < k ? (folded[to] as string) : "";
    const forms = new Set([own]);
    if (left) forms.add(left + own.slice(1));
    if (right) forms.add(own.slice(0, -1) + right);
    if (left && right && own.length > 1) forms.add(left + own.slice(1, -1) + right);
    for (const form of forms) add(form, from);
  }
}

const units16 = (s: string): number[] => Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));

const SMALL = /^\p{Ll}/u;
const LETTER = /^[\p{L}\p{N}\p{M}]$/u;

/** Whether the unit at `i` is part of a letter, a digit or a mark. */
function isLetter(units: ArrayLike<number>, i: number): boolean {
  const c = units[i] as number;
  if (c < 128) return (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || (c >= 65 && c <= 90);
  const code =
    c >= 0xdc00 && c <= 0xdfff && i > 0
      ? (((units[i - 1] as number) - 0xd800) << 10) + c - 0xdc00 + 0x10000
      : c >= 0xd800 && c <= 0xdbff
        ? (((c - 0xd800) << 10) + (units[i + 1] as number) - 0xdc00 + 0x10000)
        : c;
  return LETTER.test(String.fromCodePoint(code));
}

/**
 * Of the matches with edits of one term that overlap, keeps the one that fits best: fewest edits, then ends
 * that are those of the term, then nearest in length.
 */
function closest(near: Candidate[], lengths: readonly number[]): Candidate[] {
  const off = (c: Candidate) => Math.abs(c.length - (lengths[c.term] as number));
  near.sort(
    (a, b) =>
      a.term - b.term ||
      a.edits - b.edits ||
      (a.ends as number) - (b.ends as number) ||
      off(a) - off(b) ||
      a.from - b.from ||
      b.to - a.to,
  );
  const kept: Candidate[] = [];
  let same: Candidate[] = [];
  for (const c of near) {
    if (same[0]?.term !== c.term) same = [];
    let low = 0;
    let high = same.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((same[middle] as Candidate).from <= c.from) low = middle + 1;
      else high = middle;
    }
    const before = same[low - 1];
    const after = same[low];
    if ((before !== undefined && before.to > c.from) || (after !== undefined && after.from < c.to)) continue;
    same.splice(low, 0, c);
    kept.push(c);
  }
  return kept;
}

// Rows of the edit table, kept between calls so that a check allocates nothing.
let rows: Int32Array[] = [new Int32Array(128), new Int32Array(128), new Int32Array(128)];

/** Compares a term with the text from `from`, and calls `found` for every end within `k` edits. */
function verify(term: string, text: Folded, from: number, k: number, found: (to: number, edits: number) => void): void {
  const m = term.length;
  const width = Math.min(m + k, text.length - from);
  if (width < m - k) return;
  if ((rows[0] as Int32Array).length <= width + 1) {
    rows = [new Int32Array(width * 2), new Int32Array(width * 2), new Int32Array(width * 2)];
  }
  let [two, one, row] = rows as [Int32Array, Int32Array, Int32Array];
  const units = text.units;
  const big = k + 1;
  for (let j = 0; j <= width; j++) one[j] = j <= k ? j : big;
  for (let i = 1; i <= m; i++) {
    const c = term.charCodeAt(i - 1);
    const low = Math.max(1, i - k);
    const high = Math.min(width, i + k);
    row[low - 1] = low === 1 && i <= k ? i : big;
    let best = row[low - 1] as number;
    for (let j = low; j <= high; j++) {
      const t = units[from + j - 1] as number;
      let d = (one[j - 1] as number) + (c === t ? 0 : 1);
      const up = (j < i + k ? (one[j] as number) : big) + 1;
      const side = (row[j - 1] as number) + 1;
      if (up < d) d = up;
      if (side < d) d = side;
      if (i > 1 && j > 1 && c === units[from + j - 2] && term.charCodeAt(i - 2) === t) {
        const swapped = (two[j - 2] as number) + 1;
        if (swapped < d) d = swapped;
      }
      row[j] = d;
      if (d < best) best = d;
    }
    if (high < width) row[high + 1] = big;
    if (best > k) return;
    const free = two;
    two = one;
    one = row;
    row = free;
  }
  for (let j = Math.max(1, m - k); j <= width; j++) {
    const d = one[j] as number;
    if (d <= k) found(from + j, d);
  }
}

/** Exact matches give way to a match with edits that holds them and is this much longer for each edit. */
const HOLDS = 4;

/**
 * Puts 0 before the matches to choose first: the exact ones, and those with edits that hold a much shorter
 * exact one, such as a whole misspelled name around one correctly spelled word of it.
 */
function rank(candidates: Candidate[], all: boolean): void {
  // Every match is wanted: nothing exact is passed over.
  const exact = all ? [] : candidates.filter((c) => c.edits === 0).sort((a, b) => a.from - b.from);
  let longest = 0;
  for (const c of exact) longest = Math.max(longest, c.to - c.from);
  for (const c of candidates) {
    c.late = c.edits === 0 ? 0 : 1;
    if (c.edits === 0 || exact.length === 0) continue;
    let low = 0;
    let high = exact.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((exact[middle] as Candidate).from < c.from) low = middle + 1;
      else high = middle;
    }
    // Exact matches that end after it starts and start before it ends. Each has to lie inside it and be short.
    let holds = false;
    for (let i = low; i > 0 && c.from - (exact[i - 1] as Candidate).from < longest; i--) {
      if ((exact[i - 1] as Candidate).to > c.from) low = i - 1;
    }
    for (let i = low; i < exact.length && (exact[i] as Candidate).from < c.to; i++) {
      const other = exact[i] as Candidate;
      if (other.to <= c.from) continue;
      holds = other.from >= c.from && other.to <= c.to && c.to - c.from - (other.to - other.from) >= HOLDS * c.edits;
      if (!holds) break;
    }
    if (holds) c.late = 0;
  }
}

/** Keeps the best matches that do not overlap: exact ones and `rank` first, then earliest, then longest. */
function resolve(candidates: Candidate[], all: boolean): Candidate[] {
  rank(candidates, all);
  candidates.sort(
    (a, b) =>
      (a.late as number) - (b.late as number) || a.from - b.from || b.to - a.to || a.edits - b.edits || a.term - b.term,
  );
  const kept: Candidate[] = [];
  // Accepted matches by start, to find a neighbour quickly. In "all" mode, one list for each term.
  const taken = new Map<number, Candidate[]>();
  for (const c of candidates) {
    const key = all ? c.term : 0;
    let list = taken.get(key);
    if (!list) {
      list = [];
      taken.set(key, list);
    }
    let low = 0;
    let high = list.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((list[middle] as Candidate).from <= c.from) low = middle + 1;
      else high = middle;
    }
    const before = list[low - 1];
    const after = list[low];
    const overlaps = (before !== undefined && before.to > c.from) || (after !== undefined && after.from < c.to);
    if (overlaps && !(all && c.edits === 0)) continue;
    list.splice(low, 0, c);
    kept.push(c);
  }
  return kept.sort((a, b) => a.from - b.from || b.to - a.to || a.term - b.term);
}

/**
 * Makes a list of terms ready, to search as many texts as you like.
 *
 * @example
 * const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
 * finder.find("Mr. Darcey bowed.") // [{ term: "Darcy", index: 1, start: 4, end: 10, edits: 1 }]
 */
export function termFinder(terms: readonly string[], options: FindOptions = {}): TermFinder {
  const list = [...terms];
  const fold: FoldOptions = { ignoreCase: options.ignoreCase ?? true, ignoreAccents: options.ignoreAccents ?? false };
  const wholeWords = options.wholeWords ?? true;
  const all = options.overlap === "all";
  const edits = options.edits ?? 0;
  const keepCapitals = options.keepCapitals ?? true;

  const folded = list.map((term) => foldTerm(term, fold));
  const capital = list.map((term) => keepCapitals && /^\s*\p{Lu}/u.test(term));
  const limits = new Int32Array(list.length);
  const lengths = folded.map((form) => form.length);
  const startsWithLetter = Uint8Array.from(folded, (form) => (form && isLetter(units16(form), 0) ? 1 : 0));
  const endsWithLetter = Uint8Array.from(folded, (form) => (form && isLetter(units16(form), form.length - 1) ? 1 : 0));
  // The first term with a given folded form is the one reported.
  const exact = new Map<string, number>();
  for (let i = 0; i < list.length; i++) {
    const form = folded[i] as string;
    if (form && !exact.has(form)) exact.set(form, i);
  }
  const partial = new Map<string, Piece[]>();
  for (const [form, i] of exact) {
    const k = allowed(edits, list[i] as string, form);
    limits[i] = k;
    if (k === 0) continue;
    pieces(form, k, (piece, offset) => {
      let at = partial.get(piece);
      if (!at) {
        at = [];
        partial.set(piece, at);
      }
      at.push({ term: i, offset });
    });
  }
  if (options.plurals) {
    for (const [form, i] of [...exact]) for (const more of plural(form)) if (!exact.has(more)) exact.set(more, i);
  }
  const patterns = [...exact.keys()].sort();
  const owners = Int32Array.from(patterns, (p) => exact.get(p) as number);
  const trie = buildTrie(patterns);
  const pieceList = [...partial.keys()].sort();
  const pieceTrie: Trie | undefined = pieceList.length > 0 ? buildTrie(pieceList) : undefined;
  const pieceOwners = pieceList.map((p) => partial.get(p) as Piece[]);

  // Where each of the last folded units started, long enough for the longest pattern.
  let longest = 0;
  for (const p of patterns) longest = Math.max(longest, p.length);
  let size = 1;
  while (size < longest + 1) size *= 2;
  const recent = new Int32Array(size);
  const mask = size - 1;
  const ascii = asciiTable(fold.ignoreCase);
  // The ASCII characters that a term can start with. Between matches, all others are passed over.
  const begins = new Uint8Array(128);
  for (let c = 0; c < 128; c++) begins[c] = step(trie, 0, ascii[c] as number) === 0 ? 0 : 1;

  /** Every exact occurrence, in one pass over the text. `from` and `to` are offsets in the text. */
  const exactMatches = (text: string): Candidate[] => {
    const found: Candidate[] = [];
    const { hit, output, next, depth, table, classOf, width, rows } = trie;
    const n = text.length;
    // Nothing below is captured by a function that changes it, so the loop keeps these in registers.
    const report = (node: number, at: number, end: number) => {
      if (wholeWords && !isWordEdge(text, end)) return;
      for (let here = hit[node] as number; here !== 0; here = next[here] as number) {
        const from = recent[(at + 1 - (depth[here] as number)) & mask] as number;
        if (from >= 0 && (!wholeWords || isWordEdge(text, from))) {
          found.push({ term: owners[output[here] as number] as number, from, to: end, edits: 0 });
        }
      }
    };

    let node = 0;
    let at = 0;
    for (let i = 0; i < n; ) {
      const c = text.charCodeAt(i);
      // Only a mark or a joiner could change what an ASCII character means. Quotes and dashes cannot.
      const after = text.charCodeAt(i + 1);
      // A missing next character gives NaN, which is not 0x300 or more either.
      if (c < 0x80 && (!(after >= 0x300) || (after >= 0x2010 && after <= 0x206f))) {
        if (node === 0 && begins[c] === 0) {
          i++;
          continue;
        }
        const unit = ascii[c] as number;
        const start = i++;
        if (unit === 32) {
          const following = text.charCodeAt(i);
          if (following <= 32 || following >= 0x80) i = spacesEnd(text, i);
        }
        recent[at & mask] = start;
        node = node < rows ? (table[node * width + (classOf[unit] as number)] as number) : step(trie, node, unit);
        if (hit[node] !== 0) report(node, at, i);
        at++;
        continue;
      }
      const { folded, end } = foldAt(text, i, fold);
      for (let j = 0; j < folded.length; j++) {
        recent[at & mask] = j === 0 ? i : -1;
        node = step(trie, node, folded.charCodeAt(j));
        if (hit[node] !== 0 && j === folded.length - 1) report(node, at, end);
        at++;
      }
      i = end;
    }
    return found;
  };

  // More than the length of any term with its edits.
  const span = Math.max(4096, 2 * longest);

  /** Occurrences with edits: only near a piece of a term that is in the text unchanged. */
  const nearMatches = (text: string, pieceTrie: Trie, candidates: Candidate[]): void => {
    const source = foldText(text, fold);
    const { units, length, starts } = source;
    // Where a match may begin or end, worked out once: many pieces are found near the same places.
    const edges = new Uint8Array(length + 1);
    for (let i = 0; i <= length; i++) {
      const offset = starts[i] as number;
      if (offset >= 0 && (!wholeWords || isWordEdge(text, offset))) edges[i] = 1;
    }
    const anyEdge = (low: number, high: number): boolean => {
      for (let i = Math.max(0, low); i <= high && i <= length; i++) if (edges[i] === 1) return true;
      return false;
    };
    // One check for each term and start. A start can only come up again while the scan is still near it, so
    // two windows of starts are enough, however long the text is.
    let checked = new Set<number>();
    let older = new Set<number>();
    let turn = span;
    const size = list.length;
    const near: Candidate[] = [];
    scan(pieceTrie, units, length, (piece, at) => {
      if (at >= turn) {
        older = at >= turn + span ? new Set() : checked;
        checked = new Set();
        turn = at + span;
      }
      for (const { term, offset } of pieceOwners[piece] as Piece[]) {
        const k = limits[term] as number;
        const expected = at - offset;
        const stop = expected + (folded[term] as string).length;
        // Without somewhere for the match to begin and to end there is nothing to check.
        if (!anyEdge(expected - k, expected + k) || !anyEdge(stop - 2 * k, stop + 2 * k)) continue;
        for (let from = Math.max(0, expected - k); from <= expected + k && from < length; from++) {
          if (edges[from] === 0 || units[from] === 32) continue;
          const key = from * size + term;
          if (checked.has(key) || older.has(key)) continue;
          checked.add(key);
          if (capital[term] && SMALL.test(text.slice(starts[from] as number, (starts[from] as number) + 2))) continue;
          // A term that begins or ends with a letter is not matched by a stretch that begins or ends with a mark.
          if (startsWithLetter[term] === 1 && !isLetter(units, from)) continue;
          verify(folded[term] as string, source, from, k, (to, d) => {
            if (d === 0 || units[to - 1] === 32 || edges[to] !== 1) return;
            if (endsWithLetter[term] === 1 && !isLetter(units, to - 1)) return;
            const form = folded[term] as string;
            const ends =
              (units[from] === form.charCodeAt(0) ? 0 : 1) + (units[to - 1] === form.charCodeAt(form.length - 1) ? 0 : 1);
            const match = { term, from: starts[from] as number, to: starts[to] as number, edits: d };
            near.push({ ...match, length: to - from, ends });
          });
        }
      }
    });
    for (const c of closest(near, lengths)) candidates.push(c);
  };

  return {
    find(text: string): TermMatch[] {
      const candidates = exactMatches(text);
      if (pieceTrie) nearMatches(text, pieceTrie, candidates);
      return resolve(candidates, all).map((c) => ({
        term: list[c.term] as string,
        index: c.term,
        start: c.from,
        end: c.to,
        edits: c.edits,
      }));
    },
  };
}

/**
 * Finds every place in a text where one of the terms appears. To search many texts for the same terms,
 * use {@link termFinder}.
 *
 * @example
 * findTerms("Straße in İstanbul", ["strasse"]) // [{ term: "strasse", index: 0, start: 0, end: 6, edits: 0 }]
 */
export function findTerms(text: string, terms: readonly string[], options?: FindOptions): TermMatch[] {
  return termFinder(terms, options).find(text);
}

import { isWordEdge } from "./boundary.js";
import type { Candidate } from "./candidate.js";
import { type FoldOptions, foldText } from "./fold.js";
import { isLetter } from "./letters.js";
import type { Piece, TermList } from "./list.js";
import { scan, type Trie } from "./trie.js";
import { verify } from "./verify.js";

/** A match with edits, with what is needed to choose between the matches of one term. */
interface Near extends Candidate {
  /** How many folded code points it covers. */
  length: number;
  /** How many of its two ends differ from the term's. */
  ends: number;
}

const SMALL = /^\p{Ll}/u;
const START = 1;
const END = 2;

/**
 * Of the matches with edits of one term that overlap, keeps the one that fits best: fewest edits, then ends
 * that are those of the term, then nearest in length (the shorter where an end differs).
 */
function closest(near: Near[], list: TermList): Near[] {
  // Where an end differs from the term's, the shorter stretch: in Japanese the other character is the next word.
  const off = (c: Near) => (c.ends > 0 ? c.length : Math.abs(c.length - (list.forms[c.term] as number[]).length));
  near.sort(
    (a, b) =>
      a.term - b.term || a.edits - b.edits || a.ends - b.ends || off(a) - off(b) || a.from - b.from || b.to - a.to,
  );
  const kept: Near[] = [];
  let same: Near[] = [];
  for (const c of near) {
    if (same[0]?.term !== c.term) same = [];
    let low = 0;
    let high = same.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((same[middle] as Near).from <= c.from) low = middle + 1;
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

/**
 * Makes the search for occurrences with edits. A term is cut into one more piece than it may have edits, so one
 * piece is in the text unchanged (Wu and Manber 1992; Li and others 2011). Only the places around a piece are
 * checked. Call only when `list.pieces` is defined.
 */
export function nearSearch(list: TermList, fold: FoldOptions, wholeWords: boolean): (text: string) => Candidate[] {
  const { forms, limits, capital, startsWithLetter, endsWithLetter, longest, pieceOwners, terms } = list;
  const pieces = list.pieces as Trie;
  // More than the length of any term with its edits.
  const span = Math.max(4096, 2 * longest);
  const size = terms.length;

  return (text) => {
    const source = foldText(text, fold);
    const { units, length, starts, ends: stops } = source;
    // A character that folds away can leave two different offsets at one folded position.
    const edges = new Uint8Array(length + 1);
    for (let i = 0; i <= length; i++) {
      const start = starts[i] as number;
      if (start < 0) continue;
      if (!wholeWords || isWordEdge(text, start)) edges[i] = START | END;
      if (wholeWords && i > 0 && stops[i - 1] !== start) {
        edges[i] = (edges[i] & START) | (isWordEdge(text, stops[i - 1]) ? END : 0);
      }
    }
    const anyEnd = (low: number, high: number): boolean => {
      const last = Math.min(high, length);
      for (let i = low; i <= last; i++) if (edges[i] & END) return true;
      return false;
    };
    // One check for each term and start. A start can only come up again while the scan is still near it, so
    // two windows of starts are enough, however long the text is.
    let checked = new Set<number>();
    let older = new Set<number>();
    let turn = span;
    const near: Near[] = [];

    const check = (term: number, from: number, k: number) => {
      const key = from * size + term;
      if (checked.has(key) || older.has(key)) return;
      checked.add(key);
      const offset = starts[from] as number;
      if (capital[term] && SMALL.test(text.slice(offset, offset + 2))) return;
      // A term that begins or ends with a letter is not matched by a stretch that begins or ends with a mark.
      if (startsWithLetter[term] === 1 && !isLetter(units[from] as number)) return;
      const form = forms[term] as number[];
      verify(form, source, from, k, (to, d) => {
        if (d === 0 || units[to - 1] === 32 || !(edges[to] & END)) return;
        if (endsWithLetter[term] === 1 && !isLetter(units[to - 1] as number)) return;
        const ends = (units[from] === form[0] ? 0 : 1) + (units[to - 1] === form.at(-1) ? 0 : 1);
        near.push({ term, from: offset, to: stops[to - 1] as number, edits: d, length: to - from, ends });
      });
    };

    scan(pieces, units, length, (piece, at) => {
      if (at >= turn) {
        older = at >= turn + span ? new Set() : checked;
        checked = new Set();
        turn = at + span;
      }
      for (const { term, offset } of pieceOwners[piece] as Piece[]) {
        const k = limits[term] as number;
        const expected = at - offset;
        const last = Math.min(expected + k, length - 1);
        for (let from = Math.max(0, expected - k); from <= last; from++) {
          if (!(edges[from] & START) || units[from] === 32) continue;
          // From this start, the match must end within k code points of the term's length.
          const stop = from + (forms[term] as number[]).length;
          if (anyEnd(stop - k, stop + k)) check(term, from, k);
        }
      }
    });
    return closest(near, list);
  };
}

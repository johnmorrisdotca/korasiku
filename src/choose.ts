import type { Candidate } from "./candidate.js";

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
export function choose(candidates: Candidate[], all: boolean): Candidate[] {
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
    // In "all" mode exact matches arrive first, in order of start, longest first at a tie.
    // Report them all, but index only those that extend the furthest end seen so far.
    // A shorter match inside a plural must not hide it from a later match with edits.
    if (all && c.edits === 0) {
      kept.push(c);
      if (c.to > (list.at(-1)?.to ?? 0)) list.push(c);
      continue;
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
    if (overlaps) continue;
    list.splice(low, 0, c);
    kept.push(c);
  }
  return kept.sort((a, b) => a.from - b.from || b.to - a.to || a.term - b.term);
}

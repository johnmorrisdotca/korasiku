// The obvious way, to hold the library to: every stretch of characters against every term.
// It shares the folding and the word edges with the library, which have tests of their own.
import { isWordEdge } from "../src/boundary.js";
import { foldTerm, foldText } from "../src/fold.js";
import type { FindOptions, TermMatch } from "../src/index.js";

/** Edit distance with swaps of neighbours, by the whole table. */
export function osa(first: string, second: string): number {
  const [a, b] = [[...first], [...second]];
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

export function slowFind(text: string, terms: readonly string[], options: FindOptions = {}): TermMatch[] {
  const fold = { ignoreCase: options.ignoreCase ?? true, ignoreAccents: options.ignoreAccents ?? false };
  const wholeWords = options.wholeWords ?? true;
  const all = options.overlap === "all";
  const { units, length, starts, ends: stops } = foldText(text, fold);
  // One entry for each code point.
  const folded = Array.from(units.subarray(0, length), (c) => String.fromCodePoint(c));
  const forms = terms.map((t) =>
    foldTerm(t, fold)
      .map((c) => String.fromCodePoint(c))
      .join(""),
  );
  const edge = (offset: number) => !wholeWords || isWordEdge(text, offset);

  const owner = new Map<string, number>();
  forms.forEach((f, i) => {
    if (f && !owner.has(f)) owner.set(f, i);
  });
  const own = [...owner];
  if (options.plurals) {
    for (const [f, i] of own) {
      if (!/[a-z]\p{M}*$/u.test(f)) continue;
      const more = [`${f}s`, `${f}es`, ...(/[^aeiou\p{M}]y$/u.test(f) ? [`${f.slice(0, -1)}ies`] : [])];
      for (const m of more) if (!owner.has(m)) owner.set(m, i);
    }
  }

  const found: { term: number; from: number; to: number; edits: number }[] = [];
  for (let from = 0; from < length; from++) {
    if (starts[from] < 0 || !edge(starts[from])) continue;
    for (let to = from + 1; to <= length; to++) {
      if (starts[to] < 0 || !edge(stops[to - 1])) continue;
      const part = folded.slice(from, to).join("");
      const exact = owner.get(part);
      if (exact !== undefined) found.push({ term: exact, from, to, edits: 0 });
      if (part[0] === " " || part.at(-1) === " ") continue;
      for (const [form, i] of own) {
        const option = options.edits ?? 0;
        const size = [...form].length;
        const characters = form.replace(/[\p{M}\u1160-\u11ff]/gu, "");
        const n = [...characters.replaceAll(" ", "")].length;
        const wanted =
          typeof option === "number" ? option : option === "auto" ? (n < 7 ? 0 : n < 10 ? 1 : 2) : option(terms[i]);
        const k = Math.max(0, Math.min(Math.floor(wanted), Math.ceil([...characters].length / 2) - 1));
        if (k === 0 || Math.abs(to - from - size) > k) continue;
        const small = /^\p{Ll}/u.test(text.slice(starts[from]));
        if ((options.keepCapitals ?? true) && /^\s*\p{Lu}/u.test(terms[i]) && small) continue;
        const letter = /^[\p{L}\p{N}\p{M}]$/u;
        const [first, last] = [[...form][0], [...form].at(-1)];
        if (letter.test(first) && !letter.test([...part][0])) continue;
        if (letter.test(last) && !letter.test([...part].at(-1))) continue;
        const d = osa(form, part);
        if (d > 0 && d <= k) found.push({ term: i, from, to, edits: d });
      }
    }
  }
  // Of one term's matches with edits that overlap, the best stays: fewest edits, then nearest in length.
  const near = found.filter((c) => c.edits > 0);
  const ends = (c: (typeof found)[number]) =>
    (folded[c.from] === [...forms[c.term]][0] ? 0 : 1) + (folded[c.to - 1] === [...forms[c.term]].at(-1) ? 0 : 1);
  const off = (c: (typeof found)[number]) =>
    ends(c) > 0 ? c.to - c.from : Math.abs(c.to - c.from - [...forms[c.term]].length);
  near.sort((a, b) => a.edits - b.edits || ends(a) - ends(b) || off(a) - off(b) || a.from - b.from || b.to - a.to);
  const best: typeof found = [];
  for (const c of near) if (!best.some((o) => o.term === c.term && o.from < c.to && c.from < o.to)) best.push(c);
  found.splice(0, found.length, ...found.filter((c) => c.edits === 0), ...best);
  // Exact matches give way to one with edits that holds every one it touches, each 4 characters shorter an edit.
  const late = (c: (typeof found)[number]) => {
    if (c.edits === 0) return 0;
    const touching = found.filter((e) => e.edits === 0 && e.from < c.to && c.from < e.to);
    const short = (e: typeof c) => stops[c.to - 1] - starts[c.from] - (stops[e.to - 1] - starts[e.from]) >= 4 * c.edits;
    return !all && touching.length > 0 && touching.every((e) => e.from >= c.from && e.to <= c.to && short(e)) ? 0 : 1;
  };
  found.sort((a, b) => late(a) - late(b) || a.from - b.from || b.to - a.to || a.edits - b.edits || a.term - b.term);
  const kept: typeof found = [];
  for (const c of found) {
    const clash = kept.some((o) => (!all || o.term === c.term) && o.from < c.to && c.from < o.to);
    if (!clash || (all && c.edits === 0)) kept.push(c);
  }
  return kept
    .sort((a, b) => a.from - b.from || b.to - a.to || a.term - b.term)
    .map((c) => ({ term: terms[c.term], index: c.term, start: starts[c.from], end: stops[c.to - 1], edits: c.edits }));
}

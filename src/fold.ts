export interface FoldOptions {
  ignoreCase: boolean;
  ignoreAccents: boolean;
}

export interface Folded {
  /** The folded text, as code points. Only the first `length` count. */
  units: Uint32Array;
  length: number;
  /** For each folded code point, the offset in the original text where its character starts, or -1 inside a character. */
  starts: Int32Array;
  /** For each folded code point, where its character ends. What folds to nothing after it is not counted. */
  ends: Int32Array;
}

const MARK = /\p{M}/u;
const ACCENTS = /[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff]/g;
const SPACE = 32;

const isSpace = (c: number): boolean =>
  c === 32 ||
  (c >= 9 && c <= 13) ||
  (c >= 0x80 &&
    (c === 0x85 ||
      c === 0xa0 ||
      c === 0x3000 ||
      c === 0x2028 ||
      c === 0x2029 ||
      (c >= 0x2000 && c <= 0x200a) ||
      c === 0x202f));

/** Whether the code point at `i` belongs to the character before it. */
function joins(text: string, i: number): number {
  const c = text.codePointAt(i) as number;
  // Punctuation, kana and ideographs never join: asking the pattern for each would be most of the time in Japanese.
  if (c < 0x300 || (c >= 0x2010 && c <= 0x206f) || (c >= 0x3000 && c <= 0x3029) || (c >= 0x3030 && c <= 0x3098))
    return 0;
  if ((c >= 0x309b && c <= 0x30ff) || (c >= 0x4e00 && c <= 0x9fff)) return 0;
  if (c === 0x200d) return i + 1 < text.length ? 1 + ((text.codePointAt(i + 1) as number) > 0xffff ? 2 : 1) : 1;
  if (c === 0xff9e || c === 0xff9f) return 1;
  if (c >= 0x1f3fb && c <= 0x1f3ff) return 2;
  const width = c > 0xffff ? 2 : 1;
  return MARK.test(text.slice(i, i + width)) ? width : 0;
}

function characterEnd(text: string, i: number): number {
  const first = text.codePointAt(i) as number;
  let end = i + (first > 0xffff ? 2 : 1);
  // A flag is two regional indicators.
  if (first >= 0x1f1e6 && first <= 0x1f1ff) {
    const next = text.codePointAt(end) ?? 0;
    if (next >= 0x1f1e6 && next <= 0x1f1ff) end += 2;
  }
  while (end < text.length) {
    const more = joins(text, end);
    if (more === 0) break;
    end += more;
  }
  return end;
}

// Putting a very long run of marks in order takes a time that grows with its square, so it is done in pieces.
function normalize(s: string, form: "NFD" | "NFKC"): string {
  return s.length <= 64 ? s.normalize(form) : (s.match(/[\s\S]{1,32}/gu) as string[]).map((p) => p.normalize(form)).join("");
}

function foldCharacter(character: string, options: FoldOptions): string {
  const c = character.charCodeAt(0);
  let s = c >= 0xff00 && c <= 0xffef ? normalize(character, "NFKC") : character;
  if (options.ignoreCase) s = s.toUpperCase().toLowerCase();
  s = normalize(s, "NFD");
  if (options.ignoreAccents) s = s.replace(ACCENTS, "");
  return s
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u2010\u2011]/g, "-")
    .replace(/\u00ad/g, "");
}

const caches: Map<string, string>[] = [new Map(), new Map(), new Map(), new Map()];

/** Folds a text for comparison and remembers where each folded character came from. */
export function foldText(text: string, options: FoldOptions): Folded {
  const n = text.length;
  const cache = caches[(options.ignoreCase ? 1 : 0) + (options.ignoreAccents ? 2 : 0)] as Map<string, string>;
  let units = new Uint32Array(n + 16);
  let starts = new Int32Array(n + 17);
  let ends = new Int32Array(n + 17);
  let length = 0;
  const lower = options.ignoreCase;
  for (let i = 0; i < n; ) {
    let c = text.charCodeAt(i);
    if (length + 1 >= units.length) [units, starts, ends] = grow(units, starts, ends, length + 64);
    if (isSpace(c)) {
      starts[length] = i;
      units[length] = SPACE;
      do i++;
      while (i < n && isSpace(text.charCodeAt(i)));
      ends[length++] = i;
      continue;
    }
    if (c < 0x80 && (i + 1 === n || text.charCodeAt(i + 1) < 0x300)) {
      if (lower && c >= 65 && c <= 90) c += 32;
      starts[length] = i++;
      ends[length] = i;
      units[length++] = c;
      continue;
    }
    const end = characterEnd(text, i);
    const character = text.slice(i, end);
    let folded = cache.get(character);
    if (folded === undefined) {
      folded = foldCharacter(character, options);
      if (cache.size < 20_000 && character.length <= 16) cache.set(character, folded);
    }
    if (length + folded.length >= units.length)
      [units, starts, ends] = grow(units, starts, ends, length + folded.length + 64);
    for (let j = 0; j < folded.length; ) {
      const code = folded.codePointAt(j) as number;
      starts[length] = j === 0 ? i : -1;
      ends[length] = end;
      units[length++] = code;
      j += code > 0xffff ? 2 : 1;
    }
    i = end;
  }
  starts[length] = n;
  return { units, length, starts, ends };
}

function grow(
  units: Uint32Array,
  starts: Int32Array,
  ends: Int32Array,
  need: number,
): [Uint32Array<ArrayBuffer>, Int32Array<ArrayBuffer>, Int32Array<ArrayBuffer>] {
  const size = Math.max(need, units.length * 2);
  const u = new Uint32Array(size);
  const s = new Int32Array(size + 1);
  const e = new Int32Array(size + 1);
  u.set(units);
  s.set(starts);
  e.set(ends);
  return [u, s, e];
}

const asciiTables: Uint8Array[] = [];

/** What each ASCII code unit becomes when nothing is joined to it. */
export function asciiTable(ignoreCase: boolean): Uint8Array {
  const setting = ignoreCase ? 1 : 0;
  let table = asciiTables[setting];
  if (!table) {
    table = new Uint8Array(128);
    for (let c = 0; c < 128; c++) table[c] = isSpace(c) ? SPACE : ignoreCase && c >= 65 && c <= 90 ? c + 32 : c;
    asciiTables[setting] = table;
  }
  return table;
}

/** Where a run of spaces that starts before `i` ends. */
export function spacesEnd(text: string, i: number): number {
  let end = i;
  while (end < text.length && isSpace(text.charCodeAt(end))) end++;
  return end;
}

/**
 * Folds the character at `i`, for anything that `asciiTable` cannot say. `folded` is its folded form and
 * `end` is where it ends.
 */
export function foldAt(text: string, i: number, options: FoldOptions): { folded: string; end: number } {
  const c = text.charCodeAt(i);
  if (isSpace(c)) return { folded: " ", end: spacesEnd(text, i + 1) };
  // An ideograph followed by another, by kana or by punctuation folds to itself.
  if (c >= 0x4e00 && c <= 0x9fff && i + 1 < text.length && joins(text, i + 1) === 0)
    return { folded: text[i] as string, end: i + 1 };
  const end = characterEnd(text, i);
  const character = text.slice(i, end);
  const cache = caches[(options.ignoreCase ? 1 : 0) + (options.ignoreAccents ? 2 : 0)] as Map<string, string>;
  let folded = cache.get(character);
  if (folded === undefined) {
    folded = foldCharacter(character, options);
    if (cache.size < 20_000 && character.length <= 16) cache.set(character, folded);
  }
  return { folded, end };
}

/** The folded form of a term as code points, without spaces at either end. */
export function foldTerm(term: string, options: FoldOptions): number[] {
  const { units, length } = foldText(term, options);
  let from = 0;
  let to = length;
  while (from < to && units[from] === SPACE) from++;
  while (to > from && units[to - 1] === SPACE) to--;
  return Array.from(units.subarray(from, to));
}

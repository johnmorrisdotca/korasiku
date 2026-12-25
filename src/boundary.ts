// A word edge is needed only between two letters of the same kind. Scripts written without spaces need none.
const WORD = /[\p{L}\p{N}\p{M}_]/u;
const SPACELESS = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
const KATAKANA = /[\p{Script=Katakana}\u30fc\uff70]/u;

/** 0: not part of a word. 1: a letter or digit of a script with spaces. 2: katakana. */
function kind(c: number): number {
  if (c < 128) return (c >= 97 && c <= 122) || (c >= 65 && c <= 90) || (c >= 48 && c <= 57) || c === 95 ? 1 : 0;
  const s = String.fromCodePoint(c);
  if (KATAKANA.test(s)) return 2;
  return WORD.test(s) && !SPACELESS.test(s) ? 1 : 0;
}

/** A soft hyphen is inside a word, and folds away: both sides of one are judged by what is around it. */
const SOFT_HYPHEN = 0xad;
// What belongs to the letter before it, which is the one that says what kind of word it is.
const ADDED = /[\p{M}\uff9e\uff9f]/u;

function codePointBefore(text: string, offset: number): number {
  let i = offset;
  while (i > 0) {
    let c = text.charCodeAt(--i);
    if (c === SOFT_HYPHEN) continue;
    if (c >= 0xdc00 && c <= 0xdfff && i > 0 && (text.codePointAt(i - 1) as number) > 0xffff) {
      c = text.codePointAt(--i) as number;
    }
    if (c < 0x300 || !ADDED.test(String.fromCodePoint(c))) return c;
  }
  return 32;
}

function codePointFrom(text: string, offset: number): number {
  let i = offset;
  while (text.charCodeAt(i) === SOFT_HYPHEN) i++;
  return text.codePointAt(i) ?? 32;
}

/** Whether a word may be cut between two characters, given as code points. */
export function isCut(before: number, after: number): boolean {
  const right = kind(after);
  return right === 0 || kind(before) !== right;
}

/** Whether `offset` of `text` is not in the middle of a word. */
export function isWordEdge(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  return isCut(codePointBefore(text, offset), codePointFrom(text, offset));
}

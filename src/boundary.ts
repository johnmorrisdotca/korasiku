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

function codePointBefore(text: string, i: number): number {
  const c = text.charCodeAt(i - 1);
  if (c >= 0xdc00 && c <= 0xdfff && i > 1) return text.codePointAt(i - 2) as number;
  return c;
}

/** Whether `offset` of `text` is not in the middle of a word. */
export function isWordEdge(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const right = kind(text.codePointAt(offset) as number);
  return right === 0 || kind(codePointBefore(text, offset)) !== right;
}

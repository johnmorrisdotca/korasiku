const LETTER = /^[\p{L}\p{N}\p{M}]$/u;

/** Whether a code point is a letter, a digit or a mark. */
export function isLetter(c: number): boolean {
  if (c < 128) return (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || (c >= 65 && c <= 90);
  return LETTER.test(String.fromCodePoint(c));
}

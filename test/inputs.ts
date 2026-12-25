// Random lists and texts from a fixed seed, shared by the tests of properties.
export function source(start: number) {
  let seed = start;
  const random = (n: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * n);
  };
  const word = (letters: readonly string[], max: number) =>
    Array.from({ length: 1 + random(max) }, () => letters[random(letters.length)] as string).join("");
  /** A list of terms and a text that has some of them, whole and with a letter lost. */
  const search = (letters: readonly string[], long = 8) => {
    const terms = Array.from({ length: 1 + random(6) }, () => word(letters, long));
    let text = word(letters, 30);
    for (const t of terms) if (random(2)) text += ` ${random(2) ? t : t.slice(0, -1)}${word(letters, 4)}`;
    return { terms, text };
  };
  return { random, word, search };
}

export const MIXED = [
  "a",
  "b",
  "c",
  "d",
  "e",
  "A",
  "B",
  "é",
  "ß",
  " ",
  " ",
  "\n",
  ".",
  ",",
  "'",
  "’",
  "-",
  "1",
  "東",
  "京",
  "の",
  "ア",
  "ー",
  "。",
  "😀",
  "𠮷",
];

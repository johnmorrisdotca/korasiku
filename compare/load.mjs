// The texts and lists of the benchmarks, from compare/data/ (see data.sh).
import { readdirSync, readFileSync } from "node:fs";

const data = (name) => readFileSync(new URL(`./data/${name}`, import.meta.url), "utf8");

let seed = 1;
export const reseed = (s) => {
  seed = s;
};
export const random = (n) => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return Math.floor((seed / 2 ** 32) * n);
};
export const shuffle = (list) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export function book(id) {
  const raw = data(`book-${id}.txt`).replace(/\r/g, "");
  return raw.slice(raw.indexOf("\n", raw.indexOf("*** START OF")) + 1, raw.indexOf("*** END OF"));
}
export const books = () => ["1342", "2600", "1184", "98"].map(book).join("\n");

/** Names of places with 500 people or more, the largest first. */
export function cities() {
  const rows = data("cities500.txt")
    .split("\n")
    .map((line) => line.split("\t"));
  rows.sort((a, b) => Number(b[14] ?? 0) - Number(a[14] ?? 0));
  return [...new Set(rows.map((r) => r[1]).filter((n) => n && n.length >= 3))];
}

export const countries = () =>
  data("countries.txt")
    .split("\n")
    .filter((line) => line && !line.startsWith("#"))
    .flatMap((line) => line.split("\t").slice(4, 6))
    .filter((n) => n && n.length >= 3);

/** The names of the characters of the four books, whole and word by word. */
export function characters() {
  const names = data("characters.tsv")
    .split("\n")
    .slice(1)
    .map((l) => l.replace(/^"|"@en$/g, "").replaceAll('\\"', '"'))
    .filter(Boolean);
  const words = names.flatMap((n) => n.split(/[\s"]+/)).filter((w) => /^\p{Lu}\p{Ll}{2,}$/u.test(w));
  return [...new Set([...names, ...words])].filter((n) => n !== "The" && n.length >= 3);
}

export const japanesePlaces = () => [
  ...new Set(
    data("places-ja.tsv")
      .split("\n")
      .slice(1)
      .map((l) => l.replace(/^"|"@ja$/g, ""))
      .filter((n) => n.length >= 2),
  ),
];
export const japaneseBook = () => data("neko.txt").replace(/\r/g, "");

export function glossary() {
  const base = new URL("./data/kubernetes/content/en/docs/", import.meta.url);
  const terms = readdirSync(new URL("reference/glossary/", base))
    .filter((f) => f.endsWith(".md") && f !== "_index.md")
    .map((f) => /^title:\s*(.+)$/m.exec(readFileSync(new URL(`reference/glossary/${f}`, base), "utf8"))?.[1])
    .filter(Boolean)
    .map((t) =>
      t
        .replace(/^["']|["']$/g, "")
        .replace(/\s*\(.*\)$/, "")
        .trim(),
    );
  const text = readdirSync(new URL("concepts/", base), { recursive: true })
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => readFileSync(new URL(`concepts/${f}`, base), "utf8"))
    .join("\n");
  return { terms: [...new Set(terms)], text };
}

/** Misspellings that people have made, with the word that was meant: Wikipedia's list. */
export function misspellings() {
  const out = [];
  for (const line of data("misspellings.wiki").split("\n")) {
    const m = /^ ?([A-Za-z]+)-(?:>|&gt;)([A-Za-z]+)\s*$/.exec(line);
    if (m && m[1].toLowerCase() !== m[2].toLowerCase()) out.push([m[1], m[2]]);
  }
  return out;
}

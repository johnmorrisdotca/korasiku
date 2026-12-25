// What a prepared list keeps. One process for each package and size: node compare/memory.mjs
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const [, , count, name] = process.argv;
if (name) {
  const { cities, reseed, shuffle } = await import("./load.mjs");
  const rivals = await import("./rivals.mjs");
  const Modern = (await import("modern-ahocorasick")).default;
  const edits = (t) => (t.length >= 10 ? 2 : t.length >= 7 ? 1 : 0);
  const make = {
    korasiku: (t) => rivals.korasiku(t, {}),
    "korasiku, edits": (t) => rivals.korasiku(t, { edits }),
    "regex (Unicode)": rivals.regexUnicode,
    "modern-ahocorasick": (t) => {
      const m = new Modern(t);
      return (text) => m.search(text);
    },
    "@stll/aho-corasick": rivals.stll,
    "@stll/fuzzy-search": (t) => rivals.stllFuzzy(t, { edits }),
    "@monyone/aho-corasick": (t) => rivals.monyone(t, { overlap: "all" }),
    obscenity: rivals.obscenity,
  }[name];
  reseed(11);
  const all = cities();
  const terms = shuffle(Number(count) <= 20000 ? all.slice(0, 20000) : all)
    .slice(0, Number(count))
    .filter((t) => t.length <= 60);
  const used = () => {
    for (let i = 0; i < 4; i++) globalThis.gc();
    const m = process.memoryUsage();
    return { js: m.heapUsed + m.arrayBuffers, rss: m.rss };
  };
  const before = used();
  const search = make(terms);
  // A first search, for whatever is put off until then.
  search("When the train from London reached Bath.");
  const after = used();
  console.log(JSON.stringify({ js: after.js - before.js, rss: after.rss - before.rss }));
  if (!search) process.exit(1);
} else {
  const out = {};
  const names = [
    "korasiku",
    "regex (Unicode)",
    "modern-ahocorasick",
    "@stll/aho-corasick",
    "@monyone/aho-corasick",
    "obscenity",
    "korasiku, edits",
    "@stll/fuzzy-search",
  ];
  for (const n of [1000, 10000, 100000]) {
    out[n] = {};
    for (const p of names) {
      try {
        const line = execFileSync(process.execPath, ["--expose-gc", new URL(import.meta.url).pathname, String(n), p], {
          timeout: 120_000,
        });
        out[n][p] = JSON.parse(line.toString());
      } catch (error) {
        out[n][p] = { error: error.message.slice(0, 100) };
      }
      console.error(n, p, JSON.stringify(out[n][p]));
    }
  }
  writeFileSync(new URL("./results/memory.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
}

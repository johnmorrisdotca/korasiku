// Puts the results of the benchmarks into compare/figures.json, which every table and graph is made from.
// Run after the benchmarks: node compare/figures.mjs. Times are marked provisional unless QUIET=1 says that
// nothing else ran on the computer.
import { readFileSync, writeFileSync } from "node:fs";
import { cpus, loadavg } from "node:os";

const read = (name) => JSON.parse(readFileSync(new URL(`./results/${name}.json`, import.meta.url), "utf8"));
const speeds = (name, counts) =>
  Object.fromEntries(
    counts.map((n) => {
      const { search, prepare, same, errors, load } = read(`${name}-${n}`);
      return [n, { search, prepare, same, errors, load }];
    }),
  );

const figures = {
  measured: new Date().toISOString().slice(0, 10),
  node: process.versions.node,
  cpu: cpus()[0].model,
  cores: cpus().length,
  load: +loadavg()[0].toFixed(1),
  provisional: process.env.QUIET !== "1",
  behaviour: read("behaviour"),
  size: read("size"),
  quality: read("quality"),
  qualityRivals: read("quality-rivals"),
  japanese: read("japanese"),
  speed: speeds("speed", [10, 1000, 10000]),
  typoSpeed: speeds("typo-speed", [10, 1000, 10000]),
  memory: read("memory"),
};
writeFileSync(new URL("./figures.json", import.meta.url), `${JSON.stringify(figures, null, 1)}\n`);
console.log(`compare/figures.json, ${figures.provisional ? "provisional" : "quiet computer"}`);

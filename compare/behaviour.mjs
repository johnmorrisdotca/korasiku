// Which packages give the matches a caller would call right. Run: node compare/behaviour.mjs [--why]
import { mkdirSync, writeFileSync } from "node:fs";
import { cases } from "./cases.mjs";
import { rivals } from "./rivals.mjs";

const groups = [...new Set(cases.map((c) => c.group))];
const why = process.argv.includes("--why");
const out = {};
console.log(["package", ...groups, "all"].join(" | "));
for (const [name, make] of Object.entries(rivals)) {
  const tally = Object.fromEntries(groups.map((g) => [g, [0, 0]]));
  let right = 0;
  const wrongOffsets = [];
  for (const c of cases) {
    tally[c.group][1]++;
    let got;
    try {
      const search = make(c.terms, c.options);
      got = search === null ? "no option" : search(c.text).sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    } catch (error) {
      got = `error: ${error.message.slice(0, 80)}`;
    }
    if (JSON.stringify(got) === JSON.stringify(c.want)) {
      tally[c.group][0]++;
      right++;
    } else {
      if (c.group === "offsets" && Array.isArray(got)) wrongOffsets.push(`${c.name}: ${JSON.stringify(got)}`);
      if (why)
        console.log(`  ${name}: ${c.group}: ${c.name}: got ${JSON.stringify(got)} want ${JSON.stringify(c.want)}`);
    }
  }
  out[name] = { groups: tally, right, of: cases.length };
  console.log([name, ...groups.map((g) => tally[g].join("/")), `${right}/${cases.length}`].join(" | "));
}
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL("./results/behaviour.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);

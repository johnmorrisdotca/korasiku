// Builds the demo into ./site: the page, its script, the comparison tables and the licence texts. Run after the library
// is built (pnpm run build).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "esbuild";
import { inLanguage, tables } from "./data.mjs";

rmSync("site", { recursive: true, force: true });
mkdirSync("site");
for (const file of ["index.html", "demo.css", "graph.css"]) cpSync(`demo/${file}`, `site/${file}`);
writeFileSync(
  "site/tables.json",
  JSON.stringify({
    en: tables.map((table) => inLanguage(table, "en")),
    ja: tables.map((table) => inLanguage(table, "ja")),
    pictures: {},
  }),
);
const kazoku = readFileSync("node_modules/@johnmorrisdotca/kazoku-ui/LICENSE", "utf8").trim();
writeFileSync(
  "site/licences.txt",
  `${readFileSync("LICENSE", "utf8").trim()}\n\n${"-".repeat(72)}\n\nKazoku UI\n\n${kazoku}\n`,
);
writeFileSync("site/.nojekyll", "");
await build({
  entryPoints: [{ in: "demo/demo.ts", out: "demo" }],
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  charset: "utf8",
  outdir: "site",
  logLevel: "warning",
});

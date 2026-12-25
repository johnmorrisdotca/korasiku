// Builds the demo into ./site: the page, its script, the comparison tables and the licence texts. Run after the library
// is built (pnpm run build).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { FAMILY, FAMILY_GROUPS, FAMILY_WORDS, familyFooter } from "@johnmorrisdotca/kazoku-ui/family-template";
import { build } from "esbuild";
import { inLanguage, tables } from "./data.mjs";

rmSync("site", { recursive: true, force: true });
mkdirSync("site");
for (const file of ["demo.css", "graph.css"]) cpSync(`demo/${file}`, `site/${file}`);
// The family's footer, with its words in both languages for the page to choose from. Kazoku UI's list holds Korasiku from
// 1.22.0, so it is added here until then.
FAMILY.push({ id: "korasiku", name: "Korasiku", kana: "コラシック" });
FAMILY_GROUPS.find((group) => group.id === "text").members.push("korasiku");
const footer = familyFooter({ id: "korasiku" })
  .replace('<span data-say="foot"></span>', "")
  .replace(/data-say="(\w+)">[^<]*/g, (_, key) => {
    const [english, japanese] = [FAMILY_WORDS.en[key], FAMILY_WORDS.ja[key]].map((text) =>
      text.replaceAll("&", "&amp;"),
    );
    return `data-en="${english}" data-ja="${japanese}">${english}`;
  });
writeFileSync(
  "site/index.html",
  readFileSync("demo/index.html", "utf8").replace("<!--family:footer-->", () => footer),
);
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

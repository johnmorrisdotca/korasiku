// The size each package adds to a page: its search, bundled, minified and gzipped. Run: node compare/size.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const here = fileURLToPath(new URL("./", import.meta.url));
const entries = {
  korasiku: 'export { termFinder } from "../dist/index.js";',
  "modern-ahocorasick": 'export { default } from "modern-ahocorasick";',
  "modern-ahocorasick/text": 'export { default } from "modern-ahocorasick/text";',
  "mark.js": 'export { default } from "mark.js";',
  "highlight-words-core": 'export { findAll } from "highlight-words-core";',
  obscenity: 'export { RegExpMatcher, parseRawPattern, toAsciiLowerCaseTransformer } from "obscenity";',
  ahocorasick: 'export { default } from "ahocorasick";',
  "@monyone/aho-corasick": 'export { AhoCorasick } from "@monyone/aho-corasick/greedy";',
  "approx-string-match": 'export { default } from "approx-string-match";',
};
const out = {};
for (const [name, contents] of Object.entries(entries)) {
  const made = await build({
    stdin: { contents, resolveDir: here },
    bundle: true,
    minify: true,
    format: "esm",
    platform: "browser",
    write: false,
    logLevel: "silent",
  });
  out[name] = gzipSync(made.outputFiles[0].contents, { level: 9 }).length;
  console.error(name, out[name]);
}
writeFileSync(new URL("./results/size.json", import.meta.url), `${JSON.stringify(out, null, 1)}\n`);

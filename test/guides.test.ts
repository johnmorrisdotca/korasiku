import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The examples of the guides, run as they are written. The lines that start //> are what an example prints.
// Built code is needed: pnpm build.
const root = new URL("..", import.meta.url).pathname;
const built = existsSync(`${root}dist/index.js`);
const guides = ["", "ja/"].flatMap((folder) =>
  readdirSync(`${root}docs/guides/${folder}`)
    .filter((file) => file.endsWith(".md"))
    .map((file) => `${folder}${file}`),
);

const examples = (guide: string) =>
  [...readFileSync(`${root}docs/guides/${guide}`, "utf8").matchAll(/^```js\n(.*?)^```$/gms)].map((block) => {
    const code = block[1] as string;
    return { code, prints: [...code.matchAll(/^\/\/> ?(.*)$/gm)].map((line) => line[1] as string) };
  });

describe.skipIf(!built).each(guides.filter((guide) => examples(guide).length > 0))("the guide %s", (guide) => {
  it.each(examples(guide))("prints what it says it prints (%#)", ({ code, prints }) => {
    const output = execFileSync(process.execPath, ["--input-type=module"], {
      input: code,
      cwd: root,
      encoding: "utf8",
    });
    expect(output.trimEnd().split("\n").filter(Boolean)).toEqual(prints);
  });
});

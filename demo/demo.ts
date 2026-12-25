import "@johnmorrisdotca/kazoku-ui/language-picker/define";
import "@johnmorrisdotca/kazoku-ui/menu/define";
import "@johnmorrisdotca/kazoku-ui/page-frame/define";
import "@johnmorrisdotca/kazoku-ui/theme-switch/define";
import type { FindOptions } from "../src/index.js";
import { termFinder } from "../src/index.js";
import { prepare } from "../src/list.js";
import { graph, type Tables } from "./graph.js";
import { element, sortable } from "./table.js";
import { EXAMPLES, WORDS } from "./words.js";

type Key = keyof typeof WORDS.en;
const $ = (id: string) => document.getElementById(id) as HTMLElement;
const language = (): "en" | "ja" => (document.documentElement.lang.startsWith("ja") ? "ja" : "en");
const say = (key: Key) => WORDS[language()][key];

const text = $("text") as HTMLTextAreaElement;
const terms = $("terms") as HTMLTextAreaElement;
const box = (id: string) => $(id) as HTMLInputElement;
let typos = "off";
/** Set by an example, and cleared by any change to the options. */
let keepCapitals = true;
let tables: Tables | undefined;
let chosenTable = "summary";

// ---- Try it ----

const list = () =>
  terms.value
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

const options = (): FindOptions => ({
  wholeWords: box("wholeWords").checked,
  ignoreCase: box("ignoreCase").checked,
  ignoreAccents: box("ignoreAccents").checked,
  plurals: box("plurals").checked,
  edits: typos === "off" ? 0 : typos === "auto" ? "auto" : Number(typos),
  keepCapitals,
});

function search(): void {
  const given = list();
  const input = text.value;
  const start = performance.now();
  const finder = termFinder(given, options());
  const parts = finder.parts(input);
  const ms = Math.max(1, Math.round(performance.now() - start));

  // The marks are drawn behind the text field, in a copy of the text with the same letters and line breaks.
  const marks = parts.map((part) => {
    if (part.matches.length === 0) return part.text;
    const mark = element("mark", part.text);
    mark.toggleAttribute(
      "data-typo",
      part.matches.every((m) => m.edits > 0),
    );
    return mark;
  });
  // A line break at the end needs something after it to take up a line.
  $("marks").replaceChildren(...marks, " ");

  const found = parts.flatMap((part) => part.matches.map((match) => ({ match, part })));
  const counts = new Map<string, { term: string; matched: string; edits: number; count: number }>();
  for (const { match } of found) {
    const matched = input.slice(match.start, match.end).replace(/\s+/g, " ");
    const key = `${match.index}\u0000${matched}`;
    const one = counts.get(key) ?? { term: match.term, matched, edits: match.edits, count: 0 };
    one.count++;
    counts.set(key, one);
  }
  $("count").textContent =
    found.length === 0
      ? say("none")
      : say(found.length === 1 ? "one_match" : "count")
          .replace("{matches}", String(found.length))
          .replace("{terms}", String(given.length))
          .replace("{ms}", String(ms));
  $("found").replaceChildren(
    ...[...counts.values()].map(({ term, matched, edits, count }) => {
      const item = element("li", element("mark", matched), matched === term ? "" : ` → ${term}`);
      if (edits > 0) item.append(element("small", ` (${say("mistake").replace("{edits}", String(edits))})`));
      if (count > 1) item.append(element("small", ` × ${count}`));
      return item;
    }),
  );
}

function use(id: string): void {
  const example = EXAMPLES.find((one) => one.id === id) ?? EXAMPLES[0];
  const chosen: { typos: string; ignoreAccents?: boolean; plurals?: boolean; keepCapitals?: boolean } = example.options;
  text.value = example.text;
  terms.value = example.terms.join("\n");
  typos = chosen.typos;
  keepCapitals = chosen.keepCapitals ?? true;
  box("wholeWords").checked = true;
  box("ignoreCase").checked = true;
  box("ignoreAccents").checked = chosen.ignoreAccents ?? false;
  box("plurals").checked = chosen.plurals ?? false;
  press();
  search();
}

function press(): void {
  for (const button of $("typos").querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset["typos"] === typos));
  }
}

// ---- How it works ----

function drawPieces(): void {
  const given = list().slice(0, 40);
  const edits = typos === "off" ? "auto" : typos === "auto" ? "auto" : Number(typos);
  const fold = { ignoreCase: box("ignoreCase").checked, ignoreAccents: box("ignoreAccents").checked };
  const prepared = prepare(given, { edits }, fold);
  const word = (points: number[]) => String.fromCodePoint(...points).replace(/ /g, "␣");
  // The machine of the pieces holds each piece as a path of characters: read the paths of each term back.
  const pieces = new Map<number, Set<string>>();
  const trie = prepared.pieces;
  const walk = (node: number, path: number[]) => {
    if (!trie) return;
    const at = trie.output[node] as number;
    if (at >= 0) {
      for (const { term } of prepared.pieceOwners[at] ?? []) {
        const set = pieces.get(term) ?? new Set<string>();
        set.add(word(path));
        pieces.set(term, set);
      }
    }
    for (let next = trie.first[node] as number; next < (trie.first[node + 1] as number); next++) {
      walk(next, [...path, trie.label[next] as number]);
    }
  };
  walk(0, []);
  const columns = [{ head: say("term") }, { head: say("compared") }, { head: say("allowed") }, { head: say("pieces") }];
  const rows = given.map((term, i) => {
    const k = prepared.limits[i] as number;
    return {
      cells: [
        { words: term, value: term },
        { words: word(prepared.forms[i] ?? []), value: word(prepared.forms[i] ?? []) },
        { words: String(k), value: k },
        { words: [...(pieces.get(i) ?? [])].join("  ·  ") || "—", value: pieces.get(i)?.size ?? 0 },
      ],
    };
  });
  $("pieces").replaceChildren(sortable(columns, rows));
}

// ---- Compare ----

function drawTable(): void {
  const all = tables?.[language()];
  if (!all) return;
  const table = all.find((one) => one.id === chosenTable) ?? (all[0] as (typeof all)[number]);
  $("tables").replaceChildren(
    ...all.map((one) => {
      const button = element("button", one.title);
      button.type = "button";
      button.setAttribute("aria-pressed", String(one.id === table.id));
      button.addEventListener("click", () => {
        chosenTable = one.id;
        drawTable();
        ($("tables").querySelector('[aria-pressed="true"]') as HTMLElement).focus();
      });
      return button;
    }),
  );
  ($("which") as HTMLSelectElement).replaceChildren(
    ...all.map((one) => new Option(one.title, one.id, false, one.id === table.id)),
  );
  $("table-title").textContent = table.title;
  $("table-note").textContent = table.note;
  $("graph").replaceChildren(...(table.graph?.length ? [graph(table, language())] : []));
  $("table").replaceChildren(
    sortable(
      table.heads.map((head) => ({ head })),
      table.rows,
      table.sortedBy,
    ),
  );
}

// ---- Tabs and language ----

const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
function show(tab: HTMLButtonElement): void {
  for (const one of tabs) {
    one.setAttribute("aria-selected", String(one === tab));
    one.tabIndex = one === tab ? 0 : -1;
    $(one.getAttribute("aria-controls") as string).hidden = one !== tab;
  }
  if (tab.id === "tab-how") drawPieces();
}
for (const [at, tab] of tabs.entries()) {
  tab.addEventListener("click", () => {
    show(tab);
    history.replaceState(history.state, "", `#${tab.getAttribute("aria-controls")}`);
  });
  tab.addEventListener("keydown", (event) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = tabs[(at + step + tabs.length) % tabs.length] as HTMLButtonElement;
    next.focus();
    next.click();
  });
}
const fromAddress = () =>
  show(tabs.find((tab) => `#${tab.getAttribute("aria-controls")}` === location.hash) ?? (tabs[0] as HTMLButtonElement));
addEventListener("hashchange", fromAddress);

$("which").addEventListener("change", (event) => {
  chosenTable = (event.target as HTMLSelectElement).value;
  drawTable();
});

let exampleNow: string = EXAMPLES[0].id;
let changed = false;

function speak(): void {
  for (const node of document.querySelectorAll<HTMLElement>("[data-say]")) {
    node.textContent = say(node.dataset["say"] as Key);
  }
  for (const node of document.querySelectorAll<HTMLElement>("[data-en]")) {
    node.textContent = (language() === "ja" ? node.dataset["ja"] : node.dataset["en"]) ?? "";
  }
  for (const node of document.querySelectorAll<HTMLElement>("[data-say-label]")) {
    node.setAttribute("aria-label", say(node.dataset["sayLabel"] as Key));
  }
  const folder = language() === "ja" ? "ja/" : "";
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-docs]")) link.href = `docs/${folder}`;
  for (const link of document.querySelectorAll<HTMLAnchorElement>("[data-guide]")) {
    link.href = `docs/${folder}guides/${link.dataset["guide"]}.html`;
  }
  document.title = say("title");
  $("examples").replaceChildren(
    ...EXAMPLES.map((example) => {
      const button = element("button", example.name[language() === "ja" ? 1 : 0]);
      button.type = "button";
      button.className = "fam-button";
      button.addEventListener("click", () => {
        exampleNow = example.id;
        changed = false;
        use(example.id);
      });
      return button;
    }),
  );
  // Until the visitor writes, the page starts with an example in the page's language.
  if (!changed && language() === "ja" && exampleNow === EXAMPLES[0].id) exampleNow = "japanese";
  if (!changed && language() === "en" && exampleNow === "japanese") exampleNow = EXAMPLES[0].id;
  if (!changed) use(exampleNow);
  else search();
  if (!$("how").hidden) drawPieces();
  drawTable();
}
new MutationObserver(speak).observe(document.documentElement, { attributeFilter: ["lang"] });

const own = () => {
  changed = true;
  search();
};
text.addEventListener("input", own);
terms.addEventListener("input", own);
for (const id of ["wholeWords", "ignoreCase", "ignoreAccents", "plurals"]) {
  box(id).addEventListener("change", () => {
    keepCapitals = true;
    search();
  });
}
$("typos").addEventListener("click", (event) => {
  const button = (event.target as Element).closest("button");
  if (!button) return;
  typos = button.dataset["typos"] as string;
  press();
  search();
});

fromAddress();
speak();

void fetch("tables.json")
  .then((response) => response.json())
  .then((loaded: Tables) => {
    tables = loaded;
    drawTable();
  });

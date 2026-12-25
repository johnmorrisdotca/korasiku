// Every table of the comparison, made from compare/figures.json, for the README, the guides and the site.
import { readFileSync } from "node:fs";

const figures = JSON.parse(readFileSync(new URL("../compare/figures.json", import.meta.url), "utf8"));
const OURS = "korasiku";

/** The name a package is shown with. `ja` is left out where it is the same. */
const NAMES = {
  "regex (plain)": ["one big regular expression, \\b", "1つの大きな正規表現（\\b）"],
  "regex (Unicode)": ["one big regular expression, Unicode", "1つの大きな正規表現（Unicode）"],
  regex: ["one big regular expression", "1つの大きな正規表現"],
  "modern-ahocorasick/text": ["modern-ahocorasick (/text)"],
  "modern-ahocorasick, lowered": ["modern-ahocorasick, lowered", "modern-ahocorasick（小文字化）"],
  "modern-ahocorasick/fast, lowered": ["modern-ahocorasick/fast, lowered", "modern-ahocorasick/fast（小文字化）"],
  "@monyone/aho-corasick + words": ["@monyone/aho-corasick + word filter", "@monyone/aho-corasick＋単語の確認"],
  "ahocorasick + words": ["ahocorasick + word filter", "ahocorasick＋単語の確認"],
  "highlight-words-core + words": ["highlight-words-core + word filter", "highlight-words-core＋単語の確認"],
  "mark.js (in jsdom)": ["mark.js (in jsdom)", "mark.js（jsdom上）"],
  "approx-string-match, one term at a time": ["approx-string-match, term by term", "approx-string-match（1語ずつ）"],
};
const named = (key, language) => {
  const pair = NAMES[key];
  return pair ? (language === "ja" ? (pair[1] ?? pair[0]) : pair[0]) : key;
};

const number = (value, digits = 0) =>
  value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const places = (value) => (value < 0.01 ? 4 : value < 1 ? 3 : value < 100 ? 1 : 0);
const time = (value) => (value === undefined || value === null ? null : number(value, places(value)));

/**
 * A table. Each column says which figure is better: "low", "high" or none. The best figure of a column is marked
 * with a star, and a figure of korasiku's that another package beats with a small triangle.
 */
function table(id, title, note, columns, rows, sortedBy) {
  const best = columns.map(({ better }, i) => {
    if (!better) return undefined;
    const values = rows.map((r) => r.values[i]).filter((v) => typeof v === "number");
    return better === "low" ? Math.min(...values) : Math.max(...values);
  });
  return {
    id,
    title,
    note,
    sortedBy,
    graph: columns.flatMap(({ better, graph }, column) =>
      better && graph !== false ? [{ column: column + 1, lower: better === "low" }] : [],
    ),
    heads: [["Package", "パッケージ"], ...columns.map((c) => c.head)],
    rows: rows.map(({ key, label, values }) => {
      const ours = key === OURS || key.startsWith(`${OURS},`);
      return {
        ours,
        name: label ?? [named(key, "en"), named(key, "ja")],
        cells: values.map((value, i) => {
          const column = columns[i];
          if (value === null || value === undefined) return { value: null, mark: "" };
          const mine = column.better && value === best[i];
          const beaten = column.better && ours && value !== best[i];
          return { value, format: column.format, mark: mine ? " ★" : beaten ? " ▾" : "" };
        }),
      };
    }),
  };
}

const fixed = (digits) => (v) => number(v, digits);
const kilobytes = (v) => (v === 0 ? "0 kB" : `${number(v / 1000, 1)} kB`);
const NATIVE = "native";

const { behaviour, speed, typoSpeed, size, memory, japanese, quality, qualityRivals, load, measured, node, cpu, cores } =
  figures;

const when = [
  `Measured ${measured} with Node ${node} on an ${cpu} with ${cores} cores.${figures.provisional ? ` The computer was busy with other work (load ${load}), so every time and memory figure is provisional.` : ""}`,
  `${measured}に、Node ${node}を使い、${cpu}（${cores}コア）のコンピューターで測りました。${figures.provisional ? `ほかの処理も動いていた（負荷${load}）ため、時間とメモリの値はすべて暫定です。` : ""}`,
];

const behaviourNames = Object.keys(behaviour);
const groups = [
  ["words", "Whole words", "単語単位"],
  ["case", "Capitals", "大文字・小文字"],
  ["accents", "Accents", "アクセント記号"],
  ["offsets", "Offsets", "位置"],
  ["overlap", "Overlaps", "重なり"],
  ["phrases", "Phrases", "フレーズ"],
  ["plurals", "Plurals", "複数形"],
  ["japanese", "Japanese", "日本語"],
  ["typos", "Typos", "打ち間違い"],
];

/** The key of a package in the table of behaviour, in the other tables. */
const same = {
  korasiku: "korasiku",
  "regex (plain)": "regex (plain)",
  "regex (Unicode)": "regex (Unicode)",
  "modern-ahocorasick": "modern-ahocorasick/text",
  "@stll/aho-corasick": "@stll/aho-corasick",
  "@monyone/aho-corasick": "@monyone/aho-corasick + words",
  ahocorasick: "ahocorasick + words",
  "highlight-words-core": "highlight-words-core + words",
  obscenity: "obscenity",
  "mark.js": "mark.js (in jsdom)",
};
const sizeKey = {
  korasiku: "korasiku",
  "modern-ahocorasick": "modern-ahocorasick/text",
  "@monyone/aho-corasick": "@monyone/aho-corasick",
  ahocorasick: "ahocorasick",
  "highlight-words-core": "highlight-words-core",
  obscenity: "obscenity",
  "mark.js": "mark.js",
};
const builtIn = (name) => name.startsWith("regex");
const exactAt = (n, key) => speed[n].search.book?.[key] ?? null;
/** The fastest way measured for a package that has more than one. */
const ways = { "modern-ahocorasick/text": ["modern-ahocorasick, lowered", "modern-ahocorasick/fast, lowered"] };
const fastest = (n, key) => {
  const times = [key, ...(ways[key] ?? [])].map((way) => exactAt(n, way)).filter((v) => v !== null);
  return times.length ? Math.min(...times) : null;
};

const summary = table(
  "summary",
  ["Every package at a glance", "全パッケージの比較"],
  [
    `Right: cases of 34, written by us for this package, that give what a caller would want. Exact search: milliseconds to search 700 kB of English for 1,000 and 10,000 names of places, lower is better, each package in its fastest way. Typos: the same for 1,000 names on a page of 5 kB, with mistakes allowed; — means the package cannot, or it failed or was too slow. Size: its search, minified and gzipped; native packages are far larger and are marked —. ${when[0]}`,
    `「正しい件数」は、このパッケージ用に私たちが作った34件のテストのうち、利用者が期待するとおりの結果になった件数です。「完全一致の検索」は、700 kBの英文から1,000件と10,000件の地名を探すのにかかる時間（ミリ秒）で、小さいほど良い値です。どのパッケージも、いちばん速くなる使い方で測っています。「打ち間違い」は、1,000件の地名を、打ち間違いを許して5 kBのページから探す時間です。—は、その機能がないか、失敗したか、遅すぎて測定をやめたことを示します。「サイズ」は検索部分をミニファイしてgzip圧縮した大きさです。ネイティブコードのパッケージはずっと大きいので—としています。${when[1]}`,
  ],
  [
    { head: ["Right, of 34", "正しい件数（34件中）"], better: "high", format: fixed(0) },
    { head: ["Exact, 1,000 terms, ms", "完全一致 1,000語（ミリ秒）"], better: "low", format: time },
    { head: ["Exact, 10,000 terms, ms", "完全一致 10,000語（ミリ秒）"], better: "low", format: time },
    { head: ["Typos, 1,000 terms, ms", "打ち間違い 1,000語（ミリ秒）"], better: "low", format: time },
    { head: ["Size", "サイズ"], better: "low", format: kilobytes },
  ],
  behaviourNames.map((key) => ({
    key,
    values: [
      behaviour[key].right,
      fastest(1000, same[key]),
      fastest(10000, same[key]),
      typoSpeed[1000].search.page?.[key] ?? null,
      builtIn(key) ? 0 : sizeKey[key] ? size[sizeKey[key]] : null,
    ],
  })),
  1,
);

const behaviourTable = table(
  "behaviour",
  ["Right results", "結果の正しさ"],
  [
    "Cases right in each group. Each package is used the way its documentation gives, and an option it lacks is left out. The cases were written for this package, from what a caller would want. Some of them test choices that this package makes, such as plurals, accents and word edges in Japanese, so full marks for it here are expected and are not proof that it is better at everything.",
    "項目ごとの正しい件数です。各パッケージはドキュメントどおりに使い、ない機能は指定していません。テストの内容は、使う側が期待する結果をもとに、このパッケージのために作りました。中には、複数形、アクセント記号、日本語の単語の区切りなど、このパッケージ独自の決め方を確かめるテストもあります。そのため、このパッケージが満点なのは当然で、あらゆる点で優れているという証明にはなりません。",
  ],
  [
    ...groups.map(([, en, ja]) => ({ head: [en, ja], graph: false, format: (v) => v })),
    { head: ["All", "合計"], better: "high", format: fixed(0) },
  ],
  behaviourNames.map((key) => ({
    key,
    values: [
      ...groups.map(([g]) => `${behaviour[key].groups[g][0]}/${behaviour[key].groups[g][1]}`),
      behaviour[key].right,
    ],
  })),
  groups.length + 1,
);

const speedNames = Object.keys(speed[1000].search.book);
const speedTable = table(
  "speed",
  ["Exact search", "完全一致の検索"],
  [
    `Milliseconds to search 700 kB of English for names of places, whole words, capitals the same. Lower is better. — means the package was left out as too slow, or failed. ${when[0]}`,
    `700 kBの英文から地名を探すのにかかる時間（ミリ秒）です。単語単位で、大文字と小文字は区別しません。小さいほど良い値です。—は、遅すぎて測定をやめたか、失敗したことを示します。${when[1]}`,
  ],
  [10, 1000, 10000].map((n) => ({
    head: [`${number(n)} terms`, `${number(n)}語`],
    better: "low",
    format: time,
  })),
  speedNames.map((key) => ({ key, values: [10, 1000, 10000].map((n) => exactAt(n, key)) })),
  2,
);

const prepareTable = table(
  "prepare",
  ["Making a list ready", "リストの準備時間"],
  [
    `Milliseconds to build from a list, the best of a few. ${when[0]}`,
    `リストから検索の準備をするのにかかる時間（ミリ秒）です。数回測ったうちの最も速い値です。${when[1]}`,
  ],
  [10, 1000, 10000].map((n) => ({ head: [`${number(n)} terms`, `${number(n)}語`], better: "low", format: time })),
  speedNames.map((key) => ({ key, values: [10, 1000, 10000].map((n) => speed[n].prepare[key] ?? null) })),
  2,
);

const typoNames = Object.keys(typoSpeed[1000].search.page);
const typoColumns = [
  [10, "book"],
  [1000, "page"],
  [1000, "book"],
  [10000, "page"],
  [10000, "100 kB"],
];
const textName = { page: ["5 kB", "5 kB"], book: ["700 kB", "700 kB"], "100 kB": ["100 kB", "100 kB"] };
const typoSpeedTable = table(
  "typo-speed",
  ["Search with typos", "打ち間違いを許す検索"],
  [
    `Milliseconds, lower is better. Every package is given the same rule: one edit from 7 characters, two from 10. approx-string-match has neither whole words nor capitals, so it does a simpler job and reports more matches. ${when[0]}`,
    `時間（ミリ秒）は、小さいほど良い値です。どのパッケージにも同じ条件を指定しました。7文字以上は1か所、10文字以上は2か所までの打ち間違いを許します。approx-string-matchは単語単位の指定も大文字・小文字の無視もできないため、より単純な処理になり、一致も多くなります。${when[1]}`,
  ],
  typoColumns.map(([n, t]) => ({
    head: [`${number(n)} terms, ${textName[t][0]}`, `${number(n)}語、${textName[t][1]}`],
    better: "low",
    format: time,
  })),
  typoNames.map((key) => ({ key, values: typoColumns.map(([n, t]) => typoSpeed[n].search[t]?.[key] ?? null) })),
  2,
);

const rules = {
  auto: ['"auto": 1 from 7, 2 from 10', '"auto"：7文字以上は1、10文字以上は2'],
  "from 5": ["1 from 5, 2 from 9", "5文字以上は1、9文字以上は2"],
  "from 8": ["1 from 8, never 2", "8文字以上は1、2は許さない"],
};
const ruleRows = (pick) => Object.keys(rules).map((key) => ({ key, label: rules[key], values: pick(quality[key]) }));
const percent = fixed(1);
const lists = [
  ["characters", "444 character names", "登場人物名 444件"],
  ["glossary", "Glossary of 163 terms", "用語集 163語"],
  ["words", "2,919 ordinary words", "ふつうの単語 2,919語"],
  ["cities1k", "1,000 places", "地名 1,000件"],
  ["cities10k", "10,000 places", "地名 10,000件"],
];

const foundTable = table(
  "found",
  ["Misspellings found", "打ち間違いを見つけた割合"],
  [
    "Percent of misspelled terms of 5 characters or more that are found, by the rule for how many edits a term may have. Real: 3,913 misspellings that people have made (Wikipedia's list). Planted: one letter lost, added, changed or swapped in a name.",
    "5文字以上の語を打ち間違えたもののうち、見つけた割合（％）を、1語に許す編集回数の条件ごとに示します。「実際の間違い」は、人が実際に打ち間違えた3,913件（Wikipediaの一覧）です。「作った間違い」は、名前の文字を抜く、足す、変える、入れ替える、のいずれかです。",
  ],
  [
    { head: ["Real", "実際の間違い"], better: "high", format: percent },
    { head: ["Planted: characters", "作った間違い：登場人物名"], better: "high", format: percent },
    { head: ["Planted: 1,000 places", "作った間違い：地名1,000件"], better: "high", format: percent },
    { head: ["Planted: 10,000 places", "作った間違い：地名10,000件"], better: "high", format: percent },
  ],
  ruleRows((q) => [q.real.share, q.planted.characters, q.planted.cities1k, q.planted.cities10k]),
);

const rightTable = table(
  "right",
  ["Matches that are right", "一致が正しい割合"],
  [
    "Percent of all matches on clean text that are exact. Every match that needed an edit is counted as wrong, which is strict: some are other spellings of the term.",
    "誤字のない文章で見つかった一致のうち、完全一致の割合（％）です。打ち間違いとして一致したものはすべて誤りと数えています。中には表記の違いにすぎないものもあるので、厳しめの数え方です。",
  ],
  lists.map(([, en, ja]) => ({ head: [en, ja], better: "high", format: percent })),
  ruleRows((q) => lists.map(([key]) => q.right[key])),
);

const rivalsRule = table(
  "typo-quality",
  ["With typos, against @stll/fuzzy-search", "打ち間違いの検索：@stll/fuzzy-search との比較"],
  [
    'Both given the rule of "auto". Found: percent of real misspellings of words of 5 characters or more. The other columns: percent of matches on clean text that are exact.',
    'どちらにも"auto"と同じ条件を指定しました。「見つけた割合」は、5文字以上の単語を実際に打ち間違えた例のうち、見つけた割合（％）です。ほかの列は、誤字のない文章での一致のうち、完全一致の割合（％）です。',
  ],
  [
    { head: ["Found", "見つけた割合"], better: "high", format: percent },
    ...Object.keys(qualityRivals.clean).map((list) => {
      const [, en, ja] = {
        characters: ["", "Right: characters", "正しい割合：登場人物名"],
        "1,000 largest cities": ["", "Right: 1,000 places", "正しい割合：地名1,000件"],
      }[list];
      return { head: [en, ja], better: "high", format: percent };
    }),
  ],
  Object.keys(qualityRivals.real).map((key) => ({
    key,
    values: [
      +((qualityRivals.real[key].long[0] / qualityRivals.real[key].long[1]) * 100).toFixed(1),
      ...Object.values(qualityRivals.clean).map((list) => +(list[key].shareRight * 100).toFixed(1)),
    ],
  })),
);

const sizeTable = table(
  "size",
  ["Size in a browser", "ブラウザーでのサイズ"],
  [
    "Each package's search, bundled, minified and gzipped. The built-in regular expression adds nothing. @stll/aho-corasick and @stll/fuzzy-search are native code (or WebAssembly) of about 1 MB and are not in the table.",
    "各パッケージの検索部分をバンドルし、ミニファイしてgzip圧縮した大きさです。組み込みの正規表現を使ってもサイズは増えません。@stll/aho-corasickと@stll/fuzzy-searchはネイティブコード（またはWebAssembly）で約1 MBのため、表にはありません。",
  ],
  [{ head: ["Gzipped", "gzip後"], better: "low", format: kilobytes }],
  Object.entries(size).map(([key, value]) => ({ key, values: [value] })),
  1,
);

const memoryNames = Object.keys(memory[1000]);
const memoryTable = table(
  "memory",
  ["Memory a list keeps", "リストが使うメモリ"],
  [
    `JavaScript heap kept by a prepared list, in MB, one process each; lower is better. Native packages keep their memory outside the heap, so their figures are not comparable and are left out. ${when[0]}`,
    `準備したリストがJavaScriptのヒープで保持するメモリ（MB）です。パッケージごとに別のプロセスで測りました。小さいほど良い値です。ネイティブコードのパッケージはヒープの外にメモリを持つため、比較できないので省いています。${when[1]}`,
  ],
  [1000, 10000, 100000].map((n) => ({
    head: [`${number(n)} terms`, `${number(n)}語`],
    better: "low",
    format: fixed(1),
  })),
  memoryNames
    .filter((key) => !key.startsWith("@stll"))
    .map((key) => ({
      key,
      label: key === "korasiku, edits" ? ["korasiku, with typos", "korasiku（打ち間違いあり）"] : undefined,
      values: [1000, 10000, 100000].map((n) => (memory[n][key]?.js === undefined ? null : memory[n][key].js / 1e6)),
    })),
);

const japaneseTable = table(
  "japanese",
  ["Japanese", "日本語の文章"],
  [
    `Names of ${number(japanese.terms)} Japanese cities in a novel of ${number(japanese.characters)} characters, without word edges. Milliseconds, lower is better; all should find the same matches. ${when[0]}`,
    `日本の市の名前${number(japanese.terms)}件を、${number(japanese.characters)}文字の小説から探しました。単語の区切りは確認していません。時間（ミリ秒）は、小さいほど良い値です。どれも同じ一致を返すはずです。${when[1]}`,
  ],
  [
    { head: ["ms", "ミリ秒"], better: "low", format: time },
    { head: ["Matches", "一致の数"], graph: false, format: fixed(0) },
  ],
  Object.entries(japanese.packages).map(([key, v]) => ({ key, values: [v.ms, v.matches] })),
  1,
);

/** Every column in which another package beats korasiku: the best of them, and how many are ahead. */
function ahead() {
  const rows = [];
  for (const one of [
    summary,
    speedTable,
    prepareTable,
    typoSpeedTable,
    rivalsRule,
    sizeTable,
    memoryTable,
    japaneseTable,
  ]) {
    const mine = one.rows.find((r) => r.ours);
    one.heads.slice(1).forEach((head, i) => {
      // The summary repeats the figures of the tables for each measure, but for the cases and the size.
      if (one.id === "summary") return;
      const cell = mine.cells[i];
      if (cell.mark !== " ▾") return;
      const lower = one.graph.find((g) => g.column === i + 1)?.lower ?? true;
      const better = one.rows
        .filter((r) => !r.ours && typeof r.cells[i].value === "number")
        .filter((r) => (lower ? r.cells[i].value < cell.value : r.cells[i].value > cell.value))
        .sort((a, b) => (lower ? a.cells[i].value - b.cells[i].value : b.cells[i].value - a.cells[i].value));
      rows.push({
        measure: [`${one.title[0]}: ${head[0]}`, `${one.title[1]}：${head[1]}`],
        best: better[0],
        mine: cell,
        at: i,
        count: better.length,
      });
    });
  }
  return {
    id: "ahead",
    title: ["Where others are better", "ほかのパッケージが上回る項目"],
    note: [
      "Every measure in which another package does better than korasiku, taken from the results by the script that makes the tables: the best such package, and how many are ahead.",
      "korasikuより良い結果のパッケージがある項目を、表を作るスクリプトが結果からすべて抜き出したものです。最も良いパッケージと、korasikuを上回るパッケージの数を示します。",
    ],
    graph: [],
    heads: [
      ["Measure", "項目"],
      ["Best other package", "最も良いパッケージ"],
      ["Its figure", "その値"],
      ["korasiku", "korasiku"],
      ["Packages ahead", "上回るパッケージ数"],
    ],
    rows: rows.map(({ measure, best, mine, at, count }) => ({
      ours: false,
      name: measure,
      cells: [
        { value: best.name[0], words: best.name },
        { value: best.cells[at].value, format: best.cells[at].format, mark: "" },
        { value: mine.value, format: mine.format, mark: "" },
        { value: count, format: fixed(0), mark: "" },
      ],
    })),
  };
}

export const tables = [
  summary,
  behaviourTable,
  speedTable,
  typoSpeedTable,
  prepareTable,
  foundTable,
  rightTable,
  rivalsRule,
  sizeTable,
  memoryTable,
  japaneseTable,
  ahead(),
];

/** A table in one language, with every cell written out. */
export function inLanguage(one, language) {
  const at = language === "ja" ? 1 : 0;
  return {
    id: one.id,
    title: one.title[at],
    note: one.note[at],
    heads: one.heads.map((head) => head[at]),
    sortedBy: one.sortedBy,
    graph: one.graph,
    rows: one.rows.map(({ ours, name, cells }) => ({
      ours,
      cells: [
        { value: name[at], words: name[at] },
        ...cells.map((cell) => {
          if (cell.words) return { value: cell.value, words: cell.words[at] };
          if (cell.value === null) return { value: null, words: "—" };
          return { value: cell.value, words: `${cell.format(cell.value)}${cell.mark}` };
        }),
      ],
    })),
  };
}

/** Single figures used in running text. */
// The smallest lead over any other package with typing mistakes, on every text with 1,000 terms or more.
const leads = [1000, 10000].flatMap((n) =>
  Object.values(typoSpeed[n].search).flatMap((byPackage) =>
    Object.entries(byPackage)
      .filter(([key]) => key !== OURS && byPackage[OURS] !== undefined)
      .map(([, value]) => value / byPackage[OURS]),
  ),
);
export const facts = {
  size: kilobytes(size.korasiku),
  right: String(behaviour.korasiku.right),
  "right.other": String(
    Math.max(
      ...Object.entries(behaviour)
        .filter(([k]) => k !== OURS)
        .map(([, v]) => v.right),
    ),
  ),
  "typo.times": number(Math.floor(Math.min(...leads) / 10) * 10),
  "found.auto": number(quality.auto.real.share, 0),
  "found.from5": number(quality["from 5"].real.share, 0),
  "right.auto.low": number(Math.floor(Math.min(...Object.values(quality.auto.right)))),
  "right.from5.low": number(Math.round(Math.min(...Object.values(quality["from 5"].right)))),
};
export { NATIVE };

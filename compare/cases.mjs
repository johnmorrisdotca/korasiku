// What a caller would call right. Each case: a list of terms, a text, and the stretches of the text that
// should be marked, in order. `want` gives them as [start, end]. Unless a case says otherwise the search is
// for whole words, without regard to capitals, and the longest of overlapping terms wins.
const at = (text, ...parts) => {
  let from = 0;
  return parts.map((part) => {
    const start = text.indexOf(part, from);
    if (start < 0) throw new Error(`${part} is not in ${text}`);
    from = start + part.length;
    return [start, from];
  });
};
const one = (group, name, terms, text, parts, options = {}) => ({
  group,
  name,
  terms,
  text,
  want: at(text, ...parts),
  options,
});

export const cases = [
  one("basic", "one term twice", ["cat"], "The cat saw a cat.", ["cat", "cat"]),
  one("basic", "characters that mean something in a pattern", ["C++", "a.b"], "I use C++ and a.b, not axb.", [
    "C++",
    "a.b",
  ]),
  one(
    "words",
    "not inside a longer word",
    ["art"],
    "The artist made art.",
    ["art."].map((s) => s.slice(0, 3)),
  ),
  one("words", "inside a longer word when asked", ["art"], "Start art", ["art", "art"], { wholeWords: false }),
  one("words", "next to an accented letter", ["caf"], "le café", []),
  one("words", "a soft hyphen and accent after an exact match", ["abc"], "abc\u00ad\u0300", [], {
    ignoreAccents: true,
  }),
  one("words", "a soft hyphen and accent after a typo", ["abc"], "abx\u00ad\u0300", [], {
    ignoreAccents: true,
    edits: 1,
  }),
  one("words", "a soft hyphen and accent between a typo and punctuation", ["abc"], "ab\u00ad\u0300.", [], {
    ignoreAccents: true,
    edits: 1,
  }),
  one("words", "a soft hyphen and accent before a word", ["b"], "a\u00ad\u0300b", [], { ignoreAccents: true }),
  one("words", "a soft hyphen and accent before a typo", ["abc"], "a\u00ad\u0300abx", [], {
    ignoreAccents: true,
    edits: 1,
  }),
  one("offsets", "a typo after a leading soft hyphen and accent", ["abc"], "\u00ad\u0300abx", ["abx"], {
    ignoreAccents: true,
    edits: 1,
  }),
  one("offsets", "a typo before a trailing soft hyphen", ["abc"], "abx\u00ad", ["abx"], { edits: 1 }),
  one("words", "a typo before a soft hyphen and accent inside a word", ["abc"], "axc\u00ad\u0300", ["axc"], {
    wholeWords: false,
    ignoreAccents: true,
    edits: 1,
  }),
  one("words", "a term that starts with an accent", ["été"], "un été chaud", ["été"]),
  one("words", "a term in Cyrillic", ["мир"], "весь мир, мировой", ["мир"]),
  one("case", "capitals", ["new york"], "NEW YORK", ["NEW YORK"]),
  one("case", "German sharp s", ["strasse"], "Die Straße ist lang", ["Straße"]),
  one("case", "Greek final sigma", ["οδος"], "ΟΔΟΣ", ["ΟΔΟΣ"]),
  one("accents", "one character or two", ["café"], "a cafe\u0301 here", ["cafe\u0301"]),
  one("accents", "accents ignored", ["Zurich", "Montreal"], "Zürich and Montréal", ["Zürich", "Montréal"], {
    ignoreAccents: true,
  }),
  one("accents", "Turkish capital I with a dot", ["istanbul"], "İstanbul", ["İstanbul"], { ignoreAccents: true }),
  one("offsets", "after a sharp s", ["cat"], "ß ß ß cat", ["cat"]),
  one("offsets", "after a capital I with a dot", ["cat"], "İİİ cat", ["cat"]),
  one("offsets", "after combined accents", ["cat"], "e\u0301e\u0301 cat", ["cat"], { ignoreAccents: true }),
  one("offsets", "after emoji", ["cat"], "👨‍👩‍👧 🇨🇦 cat", ["cat"]),
  one(
    "offsets",
    "not part of a family emoji",
    ["👨"],
    "👨‍👩‍👧 and 👨",
    ["👨"].map(() => "👨"),
    {},
  ),
  one("overlap", "the longest wins", ["New", "New York", "York City"], "New York City", ["New York"]),
  one("overlap", "every match when asked", ["New", "New York", "York City"], "New York City", [], { overlap: "all" }),
  one("overlap", "a longer term that is not a word there", ["New York", "New York Cit"], "New York City", ["New York"]),
  one("overlap", "inside another term", ["she", "he", "hers"], "ushers", ["she"], { wholeWords: false }),
  one("phrases", "a line break between words", ["New York"], "in New\nYork now", ["New\nYork"]),
  one("phrases", "two spaces and a no-break space", ["New York"], "New  York, New\u00a0York", [
    "New  York",
    "New\u00a0York",
  ]),
  one("phrases", "a curly apostrophe", ["rock'n'roll", "O'Brien"], "Mr. O’Brien", ["O’Brien"]),
  one("plurals", "s and es and ies", ["cat", "box", "city"], "cats, boxes, cities", ["cats", "boxes", "cities"], {
    plurals: true,
  }),
  one("plurals", "a soft hyphen and accent after a plural", ["abc"], "abcs\u00ad\u0300", [], {
    plurals: true,
    ignoreAccents: true,
    edits: 1,
  }),
  one("plurals", "a typo overlaps only the plural", ["see"], "seese", [], {
    wholeWords: false,
    overlap: "all",
    plurals: true,
    edits: 1,
  }),
  one("plurals", "a typo overlaps only the plural after a ligature", ["ﬆa"], "ﬆasa", [], {
    wholeWords: false,
    overlap: "all",
    plurals: true,
    edits: 1,
  }),
  one("plurals", "a substitution starts on the last letter of the plural", ["sabab"], "sababsaxab", [], {
    wholeWords: false,
    overlap: "all",
    plurals: true,
    edits: 1,
  }),
  one("japanese", "no spaces", ["東京", "京都"], "私は東京に住んでいます", ["東京"]),
  one("japanese", "the longest of two", ["東京", "東京都"], "東京都に行く", ["東京都"]),
  one("japanese", "katakana word not inside another", ["イン"], "インドのイン", ["イン"]).valueOf(),
  one("japanese", "half-width katakana", ["カメラ"], "ｶﾒﾗを買う", ["ｶﾒﾗ"]),
  one("japanese", "a Latin term inside Japanese", ["iPhone"], "新しいiPhoneです", ["iPhone"]),
  one("typos", "a letter too many", ["Darcy"], "Mr. Darcey bowed", ["Darcey"], { edits: 1 }),
  one("typos", "two letters swapped", ["Elizabeth"], "Dear Elizabteh,", ["Elizabteh"], { edits: 1 }),
  one("typos", "a phrase with a mistake", ["New York"], "in Nwe\nYork", ["Nwe\nYork"], { edits: 1 }),
];
// Stretches that overlap or start after the first occurrence.
const set = (name, want) => {
  cases.find((c) => c.name === name).want = want;
};
set("every match when asked", [
  [0, 8],
  [0, 3],
  [4, 13],
]);
set("a typo overlaps only the plural", [[0, 4], [0, 3]]);
set("a typo overlaps only the plural after a ligature", [[0, 3], [0, 2]]);
set("a substitution starts on the last letter of the plural", [[0, 6], [0, 5]]);
set("not inside a longer word", [[16, 19]]);
set("not part of a family emoji", [[13, 15]]);
set("katakana word not inside another", [[4, 6]]);

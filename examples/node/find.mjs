import { termFinder } from "@johnmorrisdotca/korasiku";

const finder = termFinder(["Elizabeth", "Darcy"], { edits: "auto" });
const text = "Elisabeth bowed to Darcy.";
for (const { term, start, end, edits } of finder.find(text)) console.log(term, text.slice(start, end), edits);
// Elizabeth Elisabeth 1
// Darcy Darcy 0
console.log(finder.highlight(text));
// <mark>Elisabeth</mark> bowed to <mark>Darcy</mark>.
console.log(finder.replace(text, (match) => match.term.toUpperCase()));
// ELIZABETH bowed to DARCY.

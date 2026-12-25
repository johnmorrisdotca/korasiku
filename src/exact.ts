import { isWordEdge } from "./boundary.js";
import type { Candidate } from "./candidate.js";
import { asciiTable, type FoldOptions, foldAt, spacesEnd } from "./fold.js";
import type { TermList } from "./list.js";
import { step } from "./trie.js";

/** Makes the search for every exact occurrence, in one pass over the text. */
export function exactSearch(list: TermList, fold: FoldOptions, wholeWords: boolean): (text: string) => Candidate[] {
  const { exact: trie, owners, longest } = list;
  // Where each of the last folded code points started, long enough for the longest pattern.
  let size = 1;
  while (size < longest + 1) size *= 2;
  const recent = new Int32Array(size);
  const mask = size - 1;
  const ascii = asciiTable(fold.ignoreCase);
  // The ASCII characters that a term can start with. Between matches, all others are passed over.
  const begins = new Uint8Array(128);
  for (let c = 0; c < 128; c++) begins[c] = step(trie, 0, ascii[c] as number) === 0 ? 0 : 1;

  return (text) => {
    const found: Candidate[] = [];
    const { hit, output, next, depth, table, classOf, width, rows } = trie;
    const n = text.length;
    // Nothing below is captured by a function that changes it, so the loop keeps these in registers.
    const report = (node: number, at: number, end: number) => {
      if (wholeWords && !isWordEdge(text, end)) return;
      for (let here = hit[node] as number; here !== 0; here = next[here] as number) {
        const from = recent[(at + 1 - (depth[here] as number)) & mask] as number;
        if (from >= 0 && (!wholeWords || isWordEdge(text, from))) {
          found.push({ term: owners[output[here] as number] as number, from, to: end, edits: 0 });
        }
      }
    };

    let node = 0;
    let at = 0;
    for (let i = 0; i < n; ) {
      const c = text.charCodeAt(i);
      // Only a mark or a joiner could change what an ASCII character means. Quotes and dashes cannot.
      const after = text.charCodeAt(i + 1);
      // A missing next character gives NaN, which is not 0x300 or more either.
      if (c < 0x80 && (!(after >= 0x300) || (after >= 0x2010 && after <= 0x206f))) {
        if (node === 0 && begins[c] === 0) {
          i++;
          continue;
        }
        const unit = ascii[c] as number;
        const start = i++;
        if (unit === 32) {
          const following = text.charCodeAt(i);
          if (following <= 32 || following >= 0x80) i = spacesEnd(text, i);
        }
        recent[at & mask] = start;
        node = node < rows ? (table[node * width + (classOf[unit] as number)] as number) : step(trie, node, unit);
        if (hit[node] !== 0) report(node, at, i);
        at++;
        continue;
      }
      const { folded, end } = foldAt(text, i, fold);
      for (let j = 0; j < folded.length; ) {
        const code = folded.codePointAt(j) as number;
        recent[at & mask] = j === 0 ? i : -1;
        node = step(trie, node, code);
        j += code > 0xffff ? 2 : 1;
        if (hit[node] !== 0 && j === folded.length) report(node, at, end);
        at++;
      }
      i = end;
    }
    return found;
  };
}

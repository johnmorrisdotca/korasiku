import type { Folded } from "./fold.js";

// Rows of the edit table, kept between calls so that a check allocates nothing.
let rows: Int32Array[] = [new Int32Array(128), new Int32Array(128), new Int32Array(128)];

/**
 * Compares a term with the text from `from`, and calls `found` for every end within `k` edits. A swap of two
 * neighbours is one edit, and nothing is changed twice (optimal string alignment).
 */
export function verify(
  term: readonly number[],
  text: Folded,
  from: number,
  k: number,
  found: (to: number, edits: number) => void,
): void {
  const m = term.length;
  const width = Math.min(m + k, text.length - from);
  if (width < m - k) return;
  if ((rows[0] as Int32Array).length <= width + 1) {
    rows = [new Int32Array(width * 2), new Int32Array(width * 2), new Int32Array(width * 2)];
  }
  let [two, one, row] = rows as [Int32Array, Int32Array, Int32Array];
  const units = text.units;
  const big = k + 1;
  for (let j = 0; j <= width; j++) one[j] = j <= k ? j : big;
  for (let i = 1; i <= m; i++) {
    const c = term[i - 1] as number;
    const low = Math.max(1, i - k);
    const high = Math.min(width, i + k);
    row[low - 1] = low === 1 && i <= k ? i : big;
    let best = row[low - 1] as number;
    for (let j = low; j <= high; j++) {
      const t = units[from + j - 1] as number;
      let d = (one[j - 1] as number) + (c === t ? 0 : 1);
      const up = (j < i + k ? (one[j] as number) : big) + 1;
      const side = (row[j - 1] as number) + 1;
      if (up < d) d = up;
      if (side < d) d = side;
      if (i > 1 && j > 1 && c === units[from + j - 2] && term[i - 2] === t) {
        const swapped = (two[j - 2] as number) + 1;
        if (swapped < d) d = swapped;
      }
      row[j] = d;
      if (d < best) best = d;
    }
    if (high < width) row[high + 1] = big;
    if (best > k) return;
    const free = two;
    two = one;
    one = row;
    row = free;
  }
  for (let j = Math.max(1, m - k); j <= width; j++) {
    const d = one[j] as number;
    if (d <= k) found(from + j, d);
  }
}

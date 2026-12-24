/** An Aho-Corasick machine in flat arrays. Nodes are numbered level by level, so the children of a node are neighbours. */
export interface Trie {
  label: Uint16Array;
  first: Int32Array;
  fail: Int32Array;
  /** The index of the pattern that ends here, or -1. */
  output: Int32Array;
  /** The nearest node on the failure path where a pattern ends, or 0. */
  next: Int32Array;
  depth: Int32Array;
  /** The node to report from when the machine is at this node: itself, `next`, or 0 for nothing. */
  hit: Int32Array;
  /** A number for each code unit that any pattern has, and 0 for every other. */
  classOf: Uint16Array;
  width: number;
  /** Full rows of the shallowest nodes, one column for each class. */
  table: Int32Array;
  rows: number;
}

/** How many table entries a machine may have: the first levels of any list, and all of a short one. */
const TABLE = 1 << 19;

function child(trie: Trie, node: number, c: number): number {
  const { first, label } = trie;
  let low = first[node] as number;
  let high = first[node + 1] as number;
  while (high - low > 4) {
    const middle = (low + high) >> 1;
    if ((label[middle] as number) < c) low = middle + 1;
    else high = middle + 1;
  }
  for (; low < high; low++) if (label[low] === c) return low;
  return -1;
}

/** Builds the machine for patterns that are not empty, all different and in code unit order. */
export function buildTrie(patterns: readonly string[]): Trie {
  let size = 1;
  let before = "";
  for (const p of patterns) {
    let same = 0;
    while (same < before.length && before.charCodeAt(same) === p.charCodeAt(same)) same++;
    size += p.length - same;
    before = p;
  }
  const label = new Uint16Array(size);
  const first = new Int32Array(size + 1);
  const output = new Int32Array(size).fill(-1);
  const depth = new Int32Array(size);
  const from = new Int32Array(size);
  const to = new Int32Array(size);
  to[0] = patterns.length;
  let count = 1;
  for (let node = 0; node < count; node++) {
    let low = from[node] as number;
    const high = to[node] as number;
    const d = depth[node] as number;
    if (low < high && (patterns[low] as string).length === d) output[node] = low++;
    first[node] = count;
    while (low < high) {
      const c = (patterns[low] as string).charCodeAt(d);
      let end = low + 1;
      while (end < high && (patterns[end] as string).charCodeAt(d) === c) end++;
      label[count] = c;
      depth[count] = d + 1;
      from[count] = low;
      to[count] = end;
      count++;
      low = end;
    }
  }
  first[count] = count;
  const fail = new Int32Array(size);
  const next = new Int32Array(size);
  const hit = new Int32Array(size);
  const classOf = new Uint16Array(65536);
  let width = 1;
  for (let n = 1; n < count; n++) if (classOf[label[n] as number] === 0) classOf[label[n] as number] = width++;
  const rows = Math.min(count, Math.max(1, Math.floor(TABLE / width)));
  const table = new Int32Array(rows * width);
  const trie: Trie = { label, first, output, depth, fail, next, hit, classOf, width, table, rows };
  // Nodes are in level order, so the node to fall back to is always finished before it is needed.
  for (let node = 0; node < count; node++) {
    const back = fail[node] as number;
    if (node > 0) {
      next[node] = (output[back] as number) >= 0 ? back : (next[back] as number);
      hit[node] = (output[node] as number) >= 0 ? node : (next[node] as number);
    }
    for (let n = first[node] as number; n < (first[node + 1] as number); n++) {
      fail[n] = node === 0 ? 0 : step(trie, back, label[n] as number);
    }
    if (node >= rows) continue;
    const row = node * width;
    if (node > 0) table.copyWithin(row, back * width, back * width + width);
    for (let n = first[node] as number; n < (first[node + 1] as number); n++) {
      table[row + (classOf[label[n] as number] as number)] = n;
    }
  }
  return trie;
}

/** The node reached from `node` by one code unit. */
export function step(trie: Trie, node: number, c: number): number {
  let at = node;
  while (at >= trie.rows) {
    const to = child(trie, at, c);
    if (to >= 0) return to;
    at = trie.fail[at] as number;
  }
  return trie.table[at * trie.width + (trie.classOf[c] as number)] as number;
}

/** Calls `found` for every place where a pattern occurs in the first `length` units. */
export function scan(
  trie: Trie,
  units: Uint16Array,
  length: number,
  found: (pattern: number, start: number, end: number) => void,
): void {
  const { hit, output, next, depth } = trie;
  let node = 0;
  for (let i = 0; i < length; i++) {
    node = step(trie, node, units[i] as number);
    for (let at = hit[node] as number; at !== 0; at = next[at] as number) {
      found(output[at] as number, i + 1 - (depth[at] as number), i + 1);
    }
  }
}

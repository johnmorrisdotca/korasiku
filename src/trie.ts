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
  root: Int32Array;
}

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
  const trie: Trie = {
    label,
    first,
    output,
    depth,
    fail: new Int32Array(size),
    next: new Int32Array(size),
    root: new Int32Array(65536),
  };
  for (let n = first[0] as number; n < (first[1] as number); n++) trie.root[label[n] as number] = n;
  for (let node = 1; node < count; node++) {
    for (let n = first[node] as number; n < (first[node + 1] as number); n++) {
      const c = label[n] as number;
      let back = trie.fail[node] as number;
      let target = 0;
      while (back !== 0) {
        target = child(trie, back, c);
        if (target >= 0) break;
        back = trie.fail[back] as number;
      }
      if (back === 0) target = trie.root[c] as number;
      trie.fail[n] = target;
      trie.next[n] = (output[target] as number) >= 0 ? target : (trie.next[target] as number);
    }
  }
  return trie;
}

/** Calls `found` for every place where a pattern occurs in the first `length` units. */
export function scan(trie: Trie, units: Uint16Array, length: number, found: (pattern: number, start: number, end: number) => void): void {
  const { root, fail, output, next, depth } = trie;
  let node = 0;
  for (let i = 0; i < length; i++) {
    const c = units[i] as number;
    for (;;) {
      if (node === 0) {
        node = root[c] as number;
        break;
      }
      const to = child(trie, node, c);
      if (to >= 0) {
        node = to;
        break;
      }
      node = fail[node] as number;
    }
    if (node === 0) continue;
    for (let hit = (output[node] as number) >= 0 ? node : (next[node] as number); hit !== 0; hit = next[hit] as number) {
      found(output[hit] as number, i + 1 - (depth[hit] as number), i + 1);
    }
  }
}

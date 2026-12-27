//! Aho and Corasick (1975). Nodes are built by level, with siblings in code point order.

use std::ops::Range;

#[derive(Default)]
struct Node {
    label: char,
    children: Range<usize>,
    failure: usize,
    hit: usize,
    next: usize,
    depth: usize,
    outputs: Range<usize>,
}

const ASCII: usize = 128;
const ROWS: usize = 4096;

pub(crate) struct Trie<T> {
    nodes: Vec<Node>,
    outputs: Vec<T>,
    // Complete transitions for the first levels. A large alphabet still has a small table.
    ascii: Vec<usize>,
}

impl<T> Trie<T> {
    pub fn new<P: AsRef<[char]>>(mut patterns: Vec<(P, T)>) -> Self {
        patterns.sort_by(|a, b| a.0.as_ref().cmp(b.0.as_ref()));
        let mut trie = Self { nodes: vec![Node::default()], outputs: Vec::new(), ascii: Vec::new() };
        let mut pending = Vec::with_capacity(patterns.len());
        pending.push(0..patterns.len());
        let mut at = 0;
        while at < trie.nodes.len() {
            let depth = trie.nodes[at].depth;
            let mut group = pending[at].clone();
            let first = group.start;
            while group.start < group.end && patterns[group.start].0.as_ref().len() == depth {
                group.start += 1;
            }
            trie.nodes[at].outputs = first..group.start;
            let children = trie.nodes.len();
            while group.start < group.end {
                let label = patterns[group.start].0.as_ref()[depth];
                let start = group.start;
                while group.start < group.end && patterns[group.start].0.as_ref()[depth] == label {
                    group.start += 1;
                }
                pending.push(start..group.start);
                trie.nodes.push(Node { depth: depth + 1, label, ..Node::default() });
            }
            trie.nodes[at].children = children..trie.nodes.len();
            at += 1;
        }
        trie.outputs = patterns.into_iter().map(|(_, owner)| owner).collect();
        trie.link();
        trie
    }

    fn link(&mut self) {
        self.ascii.resize(self.nodes.len().min(ROWS) * ASCII, 0);
        for at in 0..self.nodes.len() {
            let back = self.nodes[at].failure;
            let next = self.nodes[back].hit;
            self.nodes[at].next = next;
            self.nodes[at].hit = if self.nodes[at].outputs.is_empty() { next } else { at };
            if at != 0 && at < ROWS {
                self.ascii.copy_within(back * ASCII..(back + 1) * ASCII, at * ASCII);
            }
            for child in self.nodes[at].children.clone() {
                let label = self.nodes[child].label;
                if at != 0 {
                    self.nodes[child].failure = self.step(back, label);
                }
                if at < ROWS && label.is_ascii() {
                    self.ascii[at * ASCII + label as usize] = child;
                }
            }
        }
    }

    fn step(&self, mut at: usize, c: char) -> usize {
        loop {
            if at < ROWS && c.is_ascii() {
                return self.ascii[at * ASCII + c as usize];
            }
            let children = &self.nodes[at].children;
            if let Ok(i) = self.nodes[children.clone()].binary_search_by_key(&c, |node| node.label) {
                return children.start + i;
            }
            if at == 0 {
                return 0;
            }
            at = self.nodes[at].failure;
        }
    }

    pub fn scan(&self, units: &[char], mut found: impl FnMut(usize, usize, &[T])) {
        let mut at = 0;
        for (i, &c) in units.iter().enumerate() {
            at = self.step(at, c);
            let mut hit = self.nodes[at].hit;
            while hit != 0 {
                let node = &self.nodes[hit];
                found(i + 1 - node.depth, i + 1, &self.outputs[node.outputs.clone()]);
                hit = node.next;
            }
        }
    }
}

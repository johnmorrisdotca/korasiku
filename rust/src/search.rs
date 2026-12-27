use crate::{
    fold::Folded,
    list::List,
    trie::Trie,
    unicode,
    verify::{one_edit, Rows},
    Overlap,
};
use std::cmp::Reverse;
use std::collections::{BTreeMap, HashSet};

#[derive(Clone, Copy)]
pub(crate) struct Hit {
    pub index: usize,
    pub from: usize,
    pub to: usize,
    pub edits: usize,
}

// For a disjoint set, the last interval starting before the end is the only possible conflict.
fn take(taken: &mut BTreeMap<usize, usize>, hit: Hit) -> bool {
    if taken.range(..hit.to).next_back().is_some_and(|(_, &end)| end > hit.from) {
        return false;
    }
    taken.insert(hit.from, hit.to);
    true
}

struct Near {
    hit: Hit,
    ends: usize,
    distance: usize,
}

fn closest(mut near: Vec<Near>, hits: &mut Vec<Hit>) {
    near.sort_unstable_by_key(|n| {
        let h = n.hit;
        (h.index, h.edits, n.ends, n.distance, h.from, Reverse(h.to))
    });
    let mut taken = BTreeMap::new();
    let mut index = None;
    for n in near {
        if index != Some(n.hit.index) {
            index = Some(n.hit.index);
            taken.clear();
        }
        if take(&mut taken, n.hit) {
            hits.push(n.hit);
        }
    }
}

fn near_search(list: &List, pieces: &Trie<crate::list::Piece>, text: &str, source: &Folded, hits: &mut Vec<Hit>) {
    let units = &source.units;
    let mut near = Vec::new();
    let mut rows = Rows::default();
    let mut checked = HashSet::new();
    let span = list.patterns.iter().map(|p| p.form.len() + p.limit).max().unwrap_or(0).max(4096);
    let mut turn = span;
    pieces.scan(units, |at, _, owners| {
        // No later piece can reach back more than the longest form plus its edits.
        if at >= turn {
            checked.retain(|&(_, from)| from >= at - span);
            turn = at.saturating_add(span);
        }
        for piece in owners {
            let pattern = &list.patterns[piece.pattern];
            let form = &pattern.form;
            let k = pattern.limit;
            let low = at.saturating_sub(piece.offset + k);
            let high = (at + k).saturating_sub(piece.offset).min(units.len() - 1);
            for from in low..=high {
                let Some(start) = source.start(from) else { continue };
                if units[from] == ' ' || (pattern.capital && text[start..].starts_with(unicode::small)) {
                    continue;
                }
                if unicode::letter(form[0]) && !unicode::letter(units[from]) {
                    continue;
                }
                // Check the possible ends before allocating a table or recording the start.
                let first = from + form.len() - k;
                let last = (from + form.len() + k).min(units.len());
                let mut record = |length: usize, edits| {
                    let to = from + length;
                    let end = units[to - 1];
                    if end == ' '
                        || source.end(to).is_none()
                        || (unicode::letter(form[form.len() - 1]) && !unicode::letter(end))
                    {
                        return;
                    }
                    let ends = usize::from(units[from] != form[0]) + usize::from(end != form[form.len() - 1]);
                    let distance = if ends == 0 { length.abs_diff(form.len()) } else { length };
                    near.push(Near { hit: Hit { index: pattern.index, from, to, edits }, ends, distance });
                };
                if k == 1 {
                    // A direct comparison is cheaper than hashing every candidate start.
                    // Repeated hits are resolved together by closest().
                    for to in first..=last {
                        if source.end(to).is_some() && one_edit(form, &units[from..to]) {
                            record(to - from, 1);
                        }
                    }
                } else if (first..=last).any(|to| source.end(to).is_some()) && checked.insert((piece.pattern, from)) {
                    rows.verify(form, &units[from..], k, record);
                }
            }
        }
    });
    closest(near, hits);
}

fn length(text: &str, source: &Folded, hit: Hit) -> usize {
    let part = &text[source.start(hit.from).unwrap()..source.end(hit.to).unwrap()];
    part.encode_utf16().count()
}

// An exact hit can be inside another. Prefix maxima locate all hits touching a candidate,
// including one that starts well before the nearest neighbour.
fn promote(text: &str, source: &Folded, exact: &[Hit], ends: &[usize], h: Hit) -> bool {
    let first = ends.partition_point(|&end| end <= h.from);
    let touching = exact[first..].iter().take_while(|e| e.from < h.to).filter(|e| e.to > h.from);
    let mut longest = 0;
    for &e in touching {
        if e.from < h.from || e.to > h.to {
            return false;
        }
        longest = longest.max(length(text, source, e));
    }
    longest > 0 && length(text, source, h) - longest >= 4 * h.edits
}

fn choose(text: &str, source: &Folded, mut hits: Vec<Hit>, overlap: Overlap) -> Vec<Hit> {
    let order = |h: &Hit| (h.from, Reverse(h.to), h.index);
    hits.sort_unstable_by_key(order);
    if hits.iter().all(|h| h.edits == 0) {
        if overlap == Overlap::Longest {
            let mut end = 0;
            hits.retain(|h| {
                if h.from < end {
                    return false;
                }
                end = h.to;
                true
            });
        }
        return hits;
    }
    if overlap == Overlap::All {
        // All exact hits stay. The near hits of each term are already disjoint.
        let mut ends = std::collections::HashMap::new();
        for h in &hits {
            if h.edits == 0 {
                let end = ends.entry(h.index).or_insert_with(BTreeMap::new);
                let longest = end.last_key_value().map_or(0, |(_, &to)| to);
                end.insert(h.from, longest.max(h.to));
            }
        }
        hits.retain(|h| {
            h.edits == 0
                || !ends.get(&h.index).is_some_and(|e| e.range(..h.to).next_back().is_some_and(|(_, &to)| to > h.from))
        });
        return hits;
    }
    let exact: Vec<_> = hits.iter().copied().filter(|h| h.edits == 0).collect();
    let mut longest = 0;
    let ends: Vec<_> = exact
        .iter()
        .map(|h| {
            longest = longest.max(h.to);
            longest
        })
        .collect();
    let mut early = Vec::new();
    let mut late = Vec::new();
    for h in hits {
        if h.edits == 0 || promote(text, source, &exact, &ends, h) {
            early.push(h);
        } else {
            late.push(h);
        }
    }
    // For the same stretch, fewer edits win before the term index breaks a tie.
    let priority = |h: &Hit| (h.from, Reverse(h.to), h.edits, h.index);
    early.sort_unstable_by_key(priority);
    late.sort_unstable_by_key(priority);
    let mut taken = BTreeMap::new();
    early.extend(late);
    early.retain(|&h| take(&mut taken, h));
    early.sort_unstable_by_key(order);
    early
}

pub(crate) fn search(list: &List, text: &str, source: &Folded, overlap: Overlap) -> Vec<Hit> {
    let mut hits = Vec::new();
    list.exact.scan(&source.units, |from, to, owners| {
        if source.start(from).is_some() && source.end(to).is_some() {
            hits.push(Hit { index: owners[0], from, to, edits: 0 });
        }
    });
    if let Some(pieces) = &list.pieces {
        near_search(list, pieces, text, source, &mut hits);
    }
    choose(text, source, hits, overlap)
}

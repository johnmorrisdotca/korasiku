//! Exhaustive search for tests. As in test/slow.ts, share only folding and word edges.
use crate::{find_once, fold, unicode, Edits, Options, Overlap};
use std::cmp::Reverse;

fn distance(a: &[char], b: &[char]) -> usize {
    let mut d = vec![vec![0; b.len() + 1]; a.len() + 1];
    for (i, row) in d.iter_mut().enumerate() {
        row[0] = i;
    }
    for (j, cell) in d[0].iter_mut().enumerate() {
        *cell = j;
    }
    for i in 1..=a.len() {
        for j in 1..=b.len() {
            let substitution = d[i - 1][j - 1] + usize::from(a[i - 1] != b[j - 1]);
            d[i][j] = substitution.min(d[i - 1][j] + 1).min(d[i][j - 1] + 1);
            if i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1] {
                d[i][j] = d[i][j].min(d[i - 2][j - 2] + 1);
            }
        }
    }
    d[a.len()][b.len()]
}

#[derive(Clone, Copy)]
struct Candidate {
    index: usize,
    from: usize,
    to: usize,
    edits: usize,
}

impl Candidate {
    fn overlaps(self, other: Self) -> bool {
        self.from < other.to && other.from < self.to
    }

    fn length(self, text: &str, source: &fold::Folded) -> usize {
        text[source.start(self.from).unwrap()..source.end(self.to).unwrap()].encode_utf16().count()
    }
}

fn limit(term: &str, form: &[char], edits: Edits<'_>) -> usize {
    let count = form.iter().filter(|&&c| !unicode::mark(c) && !('\u{1160}'..='\u{11ff}').contains(&c)).count();
    let n = count - form.iter().filter(|&&c| c == ' ').count();
    let wanted = match edits {
        Edits::Count(k) => k as usize,
        Edits::Auto => usize::from(n >= 7) + usize::from(n >= 10),
        Edits::ByTerm(f) => f(term) as usize,
    };
    wanted.min(count.div_ceil(2).saturating_sub(1))
}

fn plural(form: &[char], part: &[char]) -> bool {
    if !form.iter().rev().find(|&&c| !unicode::mark(c)).is_some_and(|c| c.is_ascii_lowercase()) {
        return false;
    }
    if let Some(rest) = part.strip_prefix(form) {
        if rest == ['s'] || rest == ['e', 's'] {
            return true;
        }
    }
    let n = form.len();
    n > 1
        && form[n - 1] == 'y'
        && !"aeiou".contains(form[n - 2])
        && !unicode::mark(form[n - 2])
        && part.starts_with(&form[..n - 1])
        && part[n - 1..] == ['i', 'e', 's']
}

fn slow(text: &str, terms: &[String], options: Options<'_>) -> Vec<(usize, usize, usize, usize)> {
    let source = fold::Folded::new(text, options);
    let units = &source.units;
    let forms: Vec<_> = terms.iter().map(|s| fold::term(s, options)).collect();
    let own: Vec<_> = forms.iter().enumerate().filter(|&(i, f)| !f.is_empty() && !forms[..i].contains(f)).collect();
    let mut exact = Vec::new();
    let mut near = Vec::new();
    for from in 0..units.len() {
        let Some(start) = source.start(from) else { continue };
        for to in from + 1..=units.len() {
            if source.end(to).is_none() {
                continue;
            }
            let part = &units[from..to];
            let owner = own
                .iter()
                .find(|(_, f)| f.as_slice() == part)
                .or_else(|| own.iter().find(|(_, f)| options.plurals && plural(f, part)));
            if let Some(&(index, _)) = owner {
                exact.push(Candidate { index, from, to, edits: 0 });
            }
            if part[0] == ' ' || part[part.len() - 1] == ' ' {
                continue;
            }
            for &(index, form) in &own {
                let k = limit(&terms[index], form, options.edits);
                if k == 0 || part.len().abs_diff(form.len()) > k {
                    continue;
                }
                if options.keep_capitals
                    && terms[index].trim_start().starts_with(unicode::capital)
                    && text[start..].starts_with(unicode::small)
                {
                    continue;
                }
                let fits = |a, b| !unicode::letter(a) || unicode::letter(b);
                if !fits(form[0], part[0]) || !fits(*form.last().unwrap(), *part.last().unwrap()) {
                    continue;
                }
                let edits = distance(form, part);
                if edits > 0 && edits <= k {
                    near.push(Candidate { index, from, to, edits });
                }
            }
        }
    }
    near.sort_by_key(|c| {
        let form = &forms[c.index];
        let ends = usize::from(form[0] != units[c.from]) + usize::from(*form.last().unwrap() != units[c.to - 1]);
        let n = c.to - c.from;
        let off = if ends > 0 { n } else { n.abs_diff(form.len()) };
        (c.edits, ends, off, c.from, Reverse(c.to))
    });
    let mut best: Vec<Candidate> = Vec::new();
    for c in near {
        if !best.iter().any(|&b| b.index == c.index && b.overlaps(c)) {
            best.push(c);
        }
    }
    let all = options.overlap == Overlap::All;
    let mut candidates = exact.clone();
    candidates.extend(best);
    candidates.sort_by_key(|&c| {
        let touching: Vec<_> = exact.iter().filter(|&&e| e.overlaps(c)).collect();
        let late = c.edits != 0
            && (all
                || touching.is_empty()
                || touching.iter().any(|&&e| {
                    e.from < c.from || e.to > c.to || c.length(text, &source) < e.length(text, &source) + 4 * c.edits
                }));
        (late, c.from, Reverse(c.to), c.edits, c.index)
    });
    let mut kept: Vec<Candidate> = Vec::new();
    for c in candidates {
        if (all && c.edits == 0) || !kept.iter().any(|&e| (!all || e.index == c.index) && c.overlaps(e)) {
            kept.push(c);
        }
    }
    kept.sort_by_key(|c| (c.from, Reverse(c.to), c.index));
    kept.iter().map(|c| (c.index, source.start(c.from).unwrap(), source.end(c.to).unwrap(), c.edits)).collect()
}

struct Random(u64);

impl Random {
    fn pick(&mut self, n: usize) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 % n as u64) as usize
    }

    fn word(&mut self, alphabet: &[&str], length: usize) -> String {
        (0..length).map(|_| alphabet[self.pick(alphabet.len())]).collect()
    }
}

#[test]
fn compare_with_every_stretch() {
    let mut rng = Random(20261226);
    let alphabets: &[&[&str]] = &[
        &["a", "b", "c", "d", "s", "y", " ", "A", "."],
        &["ß", "s", "é", "e\u{301}", "İ", "a", "\u{ad}", "Ｘ", " ", "’", "\n"],
        &["ﾊﾞ", "バ", "ー", "ｶ", "ﾞ", "カ", "猫", "の", "。", "東", " "],
        &["😀", "🇯🇵", "👩\u{200d}💻", "a", "b", "𠮷", " ", "ß", "한", "\u{301}"],
        &["a", "b", "a", "b", "c", "d"],
    ];
    for run in 0..20_000 {
        let alphabet = alphabets[run % alphabets.len()];
        let options = Options {
            whole_words: rng.pick(2) == 0,
            ignore_case: rng.pick(2) == 0,
            ignore_accents: rng.pick(2) == 0,
            plurals: rng.pick(2) == 0,
            overlap: if rng.pick(2) == 0 { Overlap::All } else { Overlap::Longest },
            edits: [Edits::Count(0.0), Edits::Count(1.0), Edits::Count(2.0), Edits::Count(3.0), Edits::Auto]
                [rng.pick(5)],
            keep_capitals: rng.pick(2) == 0,
        };
        let mut terms = Vec::new();
        for _ in 0..1 + rng.pick(5) {
            let length = rng.pick(11);
            terms.push(rng.word(alphabet, length));
        }
        let n = rng.pick(11);
        let mut text = rng.word(alphabet, n);
        let chosen = &terms[rng.pick(terms.len())];
        let mut part: Vec<_> = chosen.chars().collect();
        if part.len() > 1 {
            let i = rng.pick(part.len() - 1);
            match rng.pick(5) {
                0 => part.swap(i, i + 1),
                1 => {
                    part.remove(i);
                }
                2 => part.insert(i, 'a'),
                3 => part[i] = 'b',
                _ => {}
            }
        }
        if rng.pick(2) == 0 {
            text.push(' ');
        }
        text.extend(part);
        if rng.pick(2) == 0 {
            text.push('s');
        }
        let actual: Vec<_> =
            find_once(&text, &terms, options).unwrap().iter().map(|m| (m.index, m.start, m.end, m.edits)).collect();
        assert_eq!(actual, slow(&text, &terms, options), "run {run}: {terms:?} in {text:?}");
    }
}

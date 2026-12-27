use crate::{fold, trie::Trie, unicode, Edits, Error, Options};
use std::collections::HashSet;

pub(crate) struct Pattern {
    pub form: Vec<char>,
    pub index: usize,
    pub limit: usize,
    pub capital: bool,
}

pub(crate) struct Piece {
    pub pattern: usize,
    pub offset: usize,
}

pub(crate) struct List {
    pub patterns: Vec<Pattern>,
    pub exact: Trie<usize>,
    pub pieces: Option<Trie<Piece>>,
}

fn limit(term: &str, form: &[char], edits: Edits<'_>) -> Result<usize, Error> {
    let mut length = 0usize;
    let mut letters = 0;
    for &c in form {
        if !unicode::mark(c) && !matches!(c, '\u{1160}'..='\u{11ff}') {
            length += 1;
            letters += usize::from(c != ' ');
        }
    }
    let wanted = match edits {
        Edits::Count(n) => n,
        Edits::Auto => match letters {
            0..=6 => 0.0,
            7..=9 => 1.0,
            _ => 2.0,
        },
        Edits::ByTerm(f) => f(term),
    };
    if wanted.is_nan() || wanted < 0.0 {
        return Err(Error::Edits);
    }
    Ok((wanted as usize).min(length.saturating_sub(1) / 2))
}

fn starts_with_capital(term: &str) -> bool {
    // ECMAScript whitespace, used by the capital rule, differs from the folding spaces.
    term.trim_start_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
        .starts_with(unicode::capital)
}

fn plurals(form: &[char], index: usize, out: &mut Vec<(Vec<char>, usize)>) {
    let last = form.iter().rev().find(|&&c| !unicode::mark(c));
    if !last.is_some_and(|c| c.is_ascii_lowercase()) {
        return;
    }
    for suffix in ["s", "es"] {
        let mut plural = form.to_vec();
        plural.extend(suffix.chars());
        out.push((plural, index));
    }
    if let [stem @ .., before, 'y'] = form {
        if !matches!(before, 'a' | 'e' | 'i' | 'o' | 'u') && !unicode::mark(*before) {
            let mut plural = stem.to_vec();
            plural.extend([*before, 'i', 'e', 's']);
            out.push((plural, index));
        }
    }
}

// Wu and Manber (1992), Li et al. (2011). A swap across a cut can change both pieces.
// Include the possible replacement at each cut, including both ends of a middle piece.
fn cut(pattern: usize, form: &[char], k: usize, out: &mut Vec<(Vec<char>, Piece)>) {
    let count = k + 1;
    let mut from = 0;
    for i in 1..=count {
        let to = ((i as u128 * form.len() as u128 + (count / 2) as u128) / count as u128) as usize;
        let own = &form[from..to];
        let left = from > 0 && form[from - 1] != own[0];
        let right = to < form.len() && form[to] != own[own.len() - 1];
        for change_left in [false, true][..=usize::from(left)].iter().copied() {
            for change_right in [false, true][..=usize::from(right)].iter().copied() {
                let mut piece = own.to_vec();
                if change_left {
                    piece[0] = form[from - 1];
                }
                if change_right {
                    piece[own.len() - 1] = form[to];
                }
                out.push((piece, Piece { pattern, offset: from }));
            }
        }
        from = to;
    }
}

impl List {
    pub fn new(terms: &[&str], options: Options<'_>) -> Result<Self, Error> {
        if let Edits::Count(n) = options.edits {
            if n.is_nan() || n < 0.0 {
                return Err(Error::Edits);
            }
        }
        let forms: Vec<_> = terms.iter().map(|s| fold::term(s, options)).collect();
        let mut seen = HashSet::new();
        let mut owners = Vec::new();
        for (index, form) in forms.iter().enumerate() {
            if !form.is_empty() && seen.insert(form.as_slice()) {
                owners.push(index);
            }
        }
        let mut patterns = Vec::with_capacity(owners.len());
        let mut extras = Vec::new();
        let mut pieces = Vec::new();
        for (index, form) in forms.into_iter().enumerate() {
            if owners.get(patterns.len()) != Some(&index) {
                continue;
            }
            let term = terms[index];
            let limit = limit(term, &form, options.edits)?;
            if limit > 0 {
                cut(patterns.len(), &form, limit, &mut pieces);
            }
            if options.plurals {
                plurals(&form, index, &mut extras);
            }
            patterns.push(Pattern { form, index, limit, capital: options.keep_capitals && starts_with_capital(term) });
        }
        // Stable ordering gives written terms priority over plurals, then the first owner.
        let mut exact: Vec<_> = patterns.iter().map(|p| (p.form.as_slice(), p.index)).collect();
        exact.extend(extras.iter().map(|(form, index)| (form.as_slice(), *index)));
        let exact = Trie::new(exact);
        let pieces = (!pieces.is_empty()).then(|| Trie::new(pieces));
        Ok(Self { patterns, exact, pieces })
    }
}

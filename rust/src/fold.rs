use crate::{unicode, Options};

fn space(c: char) -> bool {
    matches!(c, '\t'..='\r' | ' ' | '\u{85}' | '\u{a0}' | '\u{2000}'..='\u{200a}' | '\u{2028}' | '\u{2029}' | '\u{202f}' | '\u{3000}')
}

fn regional(c: char) -> bool {
    matches!(c, '\u{1f1e6}'..='\u{1f1ff}')
}

fn joins(c: char) -> bool {
    match c {
        '\0'..='\u{2ff}'
        | '\u{2010}'..='\u{206f}'
        | '\u{3000}'..='\u{3029}'
        | '\u{3030}'..='\u{3098}'
        | '\u{309b}'..='\u{30ff}'
        | '\u{4e00}'..='\u{9fff}' => false,
        '\u{ff9e}' | '\u{ff9f}' | '\u{1f3fb}'..='\u{1f3ff}' => true,
        _ => unicode::mark(c),
    }
}

fn accent(c: char) -> bool {
    matches!(c, '\u{300}'..='\u{36f}' | '\u{1ab0}'..='\u{1aff}' | '\u{1dc0}'..='\u{1dff}' | '\u{20d0}'..='\u{20ff}')
}

#[derive(Default)]
struct Buffers {
    character: Vec<char>,
    normalized: Vec<char>,
    upper: Vec<char>,
    case: Vec<char>,
    result: Vec<char>,
}

impl Buffers {
    fn fold(&mut self, options: Options<'_>) -> &[char] {
        let mut input = self.character.as_slice();
        if matches!(input[0], '\u{ff00}'..='\u{ffef}') {
            unicode::normalize(input, true, &mut self.normalized);
            input = &self.normalized;
        }
        if options.ignore_case {
            unicode::fold_case(input, &mut self.upper, &mut self.case);
            input = &self.case;
        }
        unicode::normalize(input, false, &mut self.result);
        self.result.retain_mut(|c| {
            *c = match *c {
                '\u{ad}' => return false,
                c if options.ignore_accents && accent(c) => return false,
                '\u{2018}' | '\u{2019}' | '\u{2bc}' => '\'',
                '\u{2010}' | '\u{2011}' => '-',
                c => c,
            };
            true
        });
        &self.result
    }
}

// Each call carries the whole source range, even for an expansion such as ß to ss.
fn each(text: &str, options: Options<'_>, mut emit: impl FnMut(usize, usize, &[char])) {
    let mut chars = text.char_indices().peekable();
    let mut buffers = Buffers::default();
    while let Some((start, first)) = chars.next() {
        if space(first) {
            while chars.peek().is_some_and(|&(_, c)| space(c)) {
                chars.next();
            }
            emit(start, chars.peek().map_or(text.len(), |&(i, _)| i), &[' ']);
            continue;
        }
        if first.is_ascii() && chars.peek().map_or(true, |&(_, c)| c < '\u{300}') {
            let c = if options.ignore_case { first.to_ascii_lowercase() } else { first };
            emit(start, start + 1, &[c]);
            continue;
        }
        buffers.character.clear();
        buffers.character.push(first);
        if regional(first) && chars.peek().is_some_and(|&(_, c)| regional(c)) {
            buffers.character.push(chars.next().unwrap().1);
        }
        while let Some(&(_, c)) = chars.peek() {
            if c == '\u{200d}' {
                buffers.character.push(c);
                chars.next();
                if let Some((_, next)) = chars.next() {
                    buffers.character.push(next);
                }
            } else if joins(c) {
                buffers.character.push(c);
                chars.next();
            } else {
                break;
            }
        }
        let end = chars.peek().map_or(text.len(), |&(i, _)| i);
        emit(start, end, buffers.fold(options));
    }
}

pub(crate) fn term(text: &str, options: Options<'_>) -> Vec<char> {
    let mut units = Vec::with_capacity(text.len());
    each(text, options, |_, _, part| units.extend_from_slice(part));
    let first = units.iter().take_while(|&&c| c == ' ').count();
    units.drain(..first);
    while units.last() == Some(&' ') {
        units.pop();
    }
    units
}

// Word edges use the original text. A soft hyphen can put two different byte offsets
// at the same folded position, so starts and ends are recorded separately.
fn edge(before: u8, rest: &str) -> bool {
    let after = rest.chars().find(|&c| c != '\u{ad}').map_or(0, unicode::kind);
    after == 0 || after != before
}

const INSIDE: usize = usize::MAX;

pub(crate) struct Folded {
    pub units: Vec<char>,
    starts: Vec<usize>,
    ends: Vec<usize>,
}

impl Folded {
    pub fn new(text: &str, options: Options<'_>) -> Self {
        let mut result = Self {
            units: Vec::with_capacity(text.len()),
            starts: Vec::with_capacity(text.len()),
            ends: Vec::with_capacity(text.len()),
        };
        if text.is_ascii() {
            result.ascii(text.as_bytes(), options);
            return result;
        }
        let mut before = 0;
        each(text, options, |start, end, part| {
            let can_start = !part.is_empty() && (!options.whole_words || edge(before, &text[start..]));
            if options.whole_words {
                for c in text[start..end].chars() {
                    if !matches!(c, '\u{ad}' | '\u{ff9e}' | '\u{ff9f}') && !unicode::mark(c) {
                        before = unicode::kind(c);
                    }
                }
            }
            if part.is_empty() {
                return;
            }
            let can_end = !options.whole_words || edge(before, &text[end..]);
            let from = result.units.len();
            result.units.extend_from_slice(part);
            result.starts.resize(result.units.len(), INSIDE);
            result.ends.resize(result.units.len(), INSIDE);
            if can_start {
                result.starts[from] = start;
            }
            if can_end {
                result.ends[result.units.len() - 1] = end;
            }
        });
        result
    }

    // ASCII has no expansions, joins or removed characters. A word edge is shared
    // by the previous end and the next start, even across a run of spaces.
    fn ascii(&mut self, bytes: &[u8], options: Options<'_>) {
        let mut pos = 0;
        let mut before = false;
        while pos < bytes.len() {
            let start = pos;
            let mut byte = bytes[pos];
            pos += 1;
            if byte == b' ' || (b'\t'..=b'\r').contains(&byte) {
                byte = b' ';
                while pos < bytes.len() && matches!(bytes[pos], b' ' | b'\t'..=b'\r') {
                    pos += 1;
                }
            } else if options.ignore_case {
                byte = byte.to_ascii_lowercase();
            }
            let word = byte.is_ascii_alphanumeric() || byte == b'_';
            let edge = !options.whole_words || !before || !word;
            self.units.push(byte as char);
            self.starts.push(if edge { start } else { INSIDE });
            if start != 0 {
                self.ends.push(if edge { start } else { INSIDE });
            }
            before = word;
        }
        self.ends.push(bytes.len());
    }

    pub fn start(&self, from: usize) -> Option<usize> {
        (self.starts[from] != INSIDE).then_some(self.starts[from])
    }

    pub fn end(&self, to: usize) -> Option<usize> {
        (self.ends[to - 1] != INSIDE).then_some(self.ends[to - 1])
    }
}

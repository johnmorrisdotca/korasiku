//! Unicode 17.0 properties, case mappings and normalization.

use crate::tables::*;

const MARK: u8 = 1;
const LETTER: u8 = 2;
const KATAKANA: u8 = 4;
const SPACELESS: u8 = 8;
const UPPERCASE: u8 = 16;
const LOWERCASE: u8 = 32;
const CASED: u8 = 64;
const IGNORABLE: u8 = 128;

fn range<T: Copy>(table: &[(u32, u32, T)], c: char) -> Option<T> {
    let n = c as u32;
    let i = table.partition_point(|&(_, end, _)| end < n);
    table.get(i).filter(|&&(start, _, _)| start <= n).map(|&(_, _, value)| value)
}

fn properties(c: char) -> u8 {
    if c.is_ascii() {
        return match c {
            'A'..='Z' => LETTER | UPPERCASE | CASED,
            'a'..='z' => LETTER | LOWERCASE | CASED,
            '0'..='9' => LETTER,
            '\'' | '.' | ':' | '^' | '`' => IGNORABLE,
            _ => 0,
        };
    }
    range(PROPERTIES, c).unwrap_or(0)
}

pub(crate) fn mark(c: char) -> bool {
    properties(c) & MARK != 0
}

pub(crate) fn letter(c: char) -> bool {
    properties(c) & LETTER != 0
}

pub(crate) fn capital(c: char) -> bool {
    properties(c) & UPPERCASE != 0
}

pub(crate) fn small(c: char) -> bool {
    properties(c) & LOWERCASE != 0
}

pub(crate) fn kind(c: char) -> u8 {
    if c.is_ascii() {
        return u8::from(c.is_ascii_alphanumeric() || c == '_');
    }
    let flags = properties(c);
    if flags & KATAKANA != 0 {
        2
    } else {
        u8::from(flags & (LETTER | SPACELESS) == LETTER)
    }
}

fn mapping(table: &[(u32, &'static str)], c: char) -> Option<&'static str> {
    let i = table.binary_search_by_key(&(c as u32), |&(key, _)| key).ok()?;
    Some(table[i].1)
}

fn change_case(c: char, runs: &[(u32, u32, i32)], multi: &[(u32, &'static str)], out: &mut Vec<char>) {
    if let Some(delta) = range(runs, c) {
        out.push(char::from_u32((c as i32 + delta) as u32).expect("valid case mapping"));
    } else if let Some(s) = mapping(multi, c) {
        out.extend(s.chars());
    } else {
        out.push(c);
    }
}

// The lowercase mapping of capital sigma depends on its neighbours in the uppercased character.
fn next_cased(mut chars: impl Iterator<Item = char>) -> bool {
    chars.find(|&c| properties(c) & IGNORABLE == 0).is_some_and(|c| properties(c) & CASED != 0)
}

pub(crate) fn fold_case(input: &[char], upper: &mut Vec<char>, out: &mut Vec<char>) {
    upper.clear();
    out.clear();
    for &c in input {
        if c.is_ascii() {
            upper.push(c.to_ascii_uppercase());
        } else {
            change_case(c, UPPER, UPPER_MULTI, upper);
        }
    }
    for (i, &c) in upper.iter().enumerate() {
        if c.is_ascii() {
            out.push(c.to_ascii_lowercase());
        } else if c == 'Σ'
            && next_cased(upper[..i].iter().rev().copied())
            && !next_cased(upper[i + 1..].iter().copied())
        {
            out.push('ς');
        } else {
            change_case(c, LOWER, LOWER_MULTI, out);
        }
    }
}

fn class(c: char) -> u8 {
    if c < '\u{300}' {
        return 0;
    }
    CLASSES.binary_search_by_key(&(c as u32), |&(key, _)| key).map_or(0, |i| CLASSES[i].1)
}

const S: u32 = 0xac00;
const L: u32 = 0x1100;
const V: u32 = 0x1161;
const T: u32 = 0x11a7;
const SYLLABLES: u32 = 19 * 21 * 28;

fn decompose(c: char, compatibility: bool, out: &mut Vec<char>) {
    let n = c as u32;
    if (S..S + SYLLABLES).contains(&n) {
        let index = n - S;
        out.push(char::from_u32(L + index / (21 * 28)).unwrap());
        out.push(char::from_u32(V + index / 28 % 21).unwrap());
        if index % 28 != 0 {
            out.push(char::from_u32(T + index % 28).unwrap());
        }
    } else if c.is_ascii() {
        out.push(c);
    } else {
        let form = compatibility.then(|| mapping(COMPATIBILITY, c)).flatten().or_else(|| mapping(CANONICAL, c));
        match form {
            Some(s) => out.extend(s.chars()),
            None => out.push(c),
        }
    }
}

fn compose(first: char, second: char) -> Option<char> {
    let (a, b) = (first as u32, second as u32);
    if (L..L + 19).contains(&a) && (V..V + 21).contains(&b) {
        return char::from_u32(S + ((a - L) * 21 + (b - V)) * 28);
    }
    if (S..S + SYLLABLES).contains(&a) && (a - S) % 28 == 0 && (T + 1..T + 28).contains(&b) {
        return char::from_u32(a + b - T);
    }
    let i = PAIRS.binary_search_by_key(&(a, b), |&(x, y, _)| (x, y)).ok()?;
    char::from_u32(PAIRS[i].2)
}

// Recompose in place. An intervening mark of equal or higher class blocks a pair.
fn recompose(chars: &mut Vec<char>, start: usize) {
    let mut starter = start;
    let mut write = start;
    let mut previous = 0;
    for read in start..chars.len() {
        let c = chars[read];
        let current = class(c);
        if write > start && (previous == 0 || previous < current) {
            if let Some(combined) = compose(chars[starter], c) {
                chars[starter] = combined;
                continue;
            }
        }
        if current == 0 {
            starter = write;
        }
        chars[write] = c;
        write += 1;
        previous = current;
    }
    chars.truncate(write);
}

/// NFD or NFKC. A long character is normalized a piece at a time, as in the JavaScript version.
pub(crate) fn normalize(input: &[char], compatibility: bool, out: &mut Vec<char>) {
    out.clear();
    let long = input.len() > 64 || input.iter().map(|c| c.len_utf16()).sum::<usize>() > 64;
    let size = if long { 32 } else { 64 };
    for chunk in input.chunks(size) {
        let start = out.len();
        let mut previous = 0;
        for &c in chunk {
            let first = out.len();
            decompose(c, compatibility, out);
            // Stable insertion sort within each run of marks. A starter has class zero.
            for pos in first..out.len() {
                let current = class(out[pos]);
                if current != 0 && current < previous {
                    let mut dest = pos;
                    while dest > start && class(out[dest - 1]) > current {
                        dest -= 1;
                    }
                    out[dest..=pos].rotate_right(1);
                } else {
                    previous = current;
                }
            }
        }
        if compatibility {
            recompose(out, start);
        }
    }
}

//! Run with cargo run --release from rust/benchmark. One thread, with fixed inputs.
use korasiku::{build, Edits, Options};
use std::collections::HashSet;
use std::hint::black_box;
use std::time::{Duration, Instant};

const WORDS: usize = 256;
const SIZE: usize = 8;
type Hits = Vec<(usize, usize, usize, usize)>;

fn word(seed: &mut u64) -> String {
    (0..SIZE)
        .map(|_| {
            *seed ^= *seed << 13;
            *seed ^= *seed >> 7;
            *seed ^= *seed << 17;
            (b'a' + (*seed % 10) as u8) as char
        })
        .collect()
}

fn input(count: usize) -> (Vec<String>, String) {
    let mut seed = 37;
    let mut seen = HashSet::new();
    let mut terms = Vec::with_capacity(count);
    while terms.len() < count {
        let term = word(&mut seed);
        if seen.insert(term.clone()) {
            terms.push(term);
        }
    }
    let mut words = Vec::new();
    for i in 0..WORDS {
        let mut w = match i % 8 {
            0 | 1 => terms[(i * 7919) % count].clone(),
            _ => word(&mut seed),
        };
        if i % 8 == 1 {
            let swapped = format!("{}{}{}{}", &w[..3], &w[4..5], &w[3..4], &w[5..]);
            w = swapped;
        }
        words.push(w);
    }
    (terms, words.join(" "))
}

// Full optimal string alignment on these fixed-length ASCII words. The only possible
// whole-word stretches within one edit are the individual words.
fn distance(a: &[u8], b: &[u8]) -> usize {
    let mut d = [[0; SIZE + 1]; SIZE + 1];
    for i in 0..=SIZE {
        d[i][0] = i;
        d[0][i] = i;
    }
    for i in 1..=SIZE {
        for j in 1..=SIZE {
            let change = d[i - 1][j - 1] + usize::from(a[i - 1] != b[j - 1]);
            let mut best = change.min(d[i - 1][j] + 1).min(d[i][j - 1] + 1);
            if i > 1 && j > 1 && a[i - 2] == b[j - 1] && a[i - 1] == b[j - 2] {
                best = best.min(d[i - 2][j - 2] + 1);
            }
            d[i][j] = best;
        }
    }
    d[SIZE][SIZE]
}

fn loop_over_terms(terms: &[String], words: &[&str], edits: usize) -> Hits {
    let mut best = vec![(usize::MAX, usize::MAX); words.len()];
    for (index, term) in terms.iter().enumerate() {
        for (w, slot) in words.iter().zip(&mut best) {
            let d = if edits == 0 { usize::from(term != w) } else { distance(term.as_bytes(), w.as_bytes()) };
            if d <= edits {
                *slot = (*slot).min((d, index));
            }
        }
    }
    let mut hits = Vec::new();
    for (i, (d, index)) in best.into_iter().enumerate() {
        if d <= edits {
            let start = i * (SIZE + 1);
            hits.push((index, start, start + SIZE, d));
        }
    }
    hits
}

fn median(mut run: impl FnMut() -> Hits) -> f64 {
    let mut samples = Vec::new();
    let mut elapsed = Duration::ZERO;
    while samples.len() < 3 || elapsed < Duration::from_millis(300) {
        let start = Instant::now();
        black_box(run());
        let took = start.elapsed();
        elapsed += took;
        samples.push(took);
    }
    samples.sort_unstable();
    samples[samples.len() / 2].as_secs_f64() * 1_000_000.0
}

fn main() {
    let profile = match std::env::args().nth(1).as_deref() {
        Some("profile-exact") => Some(0),
        Some("profile") => Some(1),
        _ => None,
    };
    println!("terms edits matches build_ms finder_us loop_us");
    for count in [10, 1_000, 100_000] {
        if profile.is_some() && count != 100_000 {
            continue;
        }
        let (terms, text) = input(count);
        let words: Vec<_> = text.split(' ').collect();
        for edits in 0..=1 {
            if profile.is_some_and(|k| k != edits) {
                continue;
            }
            let options = Options { edits: Edits::Count(edits as f64), ..Default::default() };
            let start = Instant::now();
            let finder = build(&terms, options).unwrap();
            let build_ms = start.elapsed().as_secs_f64() * 1_000.0;
            let search =
                || finder.find(black_box(&text)).into_iter().map(|m| (m.index, m.start, m.end, m.edits)).collect();
            if profile.is_some() {
                let until = Instant::now() + Duration::from_secs(8);
                while Instant::now() < until {
                    black_box(search());
                }
                return;
            }
            let expected = loop_over_terms(&terms, &words, edits);
            assert_eq!(search(), expected);
            let fast = median(search);
            let slow = median(|| loop_over_terms(black_box(&terms), black_box(&words), edits));
            println!("{count} {edits} {} {build_ms:.2} {fast:.2} {slow:.2}", expected.len());
        }
    }
}

// With one edit, the first difference determines where the edit must be.
// If an insertion or deletion could happen earlier among repeated letters,
// it gives the same result at the first difference.
pub(crate) fn one_edit(form: &[char], part: &[char]) -> bool {
    let i = form.iter().zip(part).take_while(|(a, b)| a == b).count();
    let a = &form[i..];
    let b = &part[i..];
    match a.len().cmp(&b.len()) {
        std::cmp::Ordering::Greater => a[1..] == *b,
        std::cmp::Ordering::Less => b[1..] == *a,
        std::cmp::Ordering::Equal => {
            !a.is_empty() && (a[1..] == b[1..] || (a.len() >= 2 && a[0] == b[1] && a[1] == b[0] && a[2..] == b[2..]))
        }
    }
}

// Optimal string alignment, with one edit for swapping adjacent code points.
// Only the band within k of the diagonal is needed. Reuse the three rows for each start.
#[derive(Default)]
pub(crate) struct Rows {
    two: Vec<usize>,
    one: Vec<usize>,
    row: Vec<usize>,
}

impl Rows {
    pub fn verify(&mut self, form: &[char], units: &[char], k: usize, mut found: impl FnMut(usize, usize)) {
        let m = form.len();
        let width = units.len().min(m.saturating_add(k));
        if width < m - k {
            return;
        }
        let big = k + 1;
        self.two.resize(width + 1, big);
        self.one.resize(width + 1, big);
        self.row.resize(width + 1, big);
        for (j, cell) in self.one[..=k].iter_mut().enumerate() {
            *cell = j;
        }
        for i in 1..=m {
            let low = i.saturating_sub(k).max(1);
            let high = width.min(i + k);
            self.row[low - 1] = if i <= k { i } else { big };
            let mut best = self.row[low - 1];
            for j in low..=high {
                let mut d = self.one[j - 1] + usize::from(form[i - 1] != units[j - 1]);
                if j < i + k {
                    d = d.min(self.one[j] + 1);
                }
                d = d.min(self.row[j - 1] + 1);
                if i >= 2 && j >= 2 && form[i - 1] == units[j - 2] && form[i - 2] == units[j - 1] {
                    d = d.min(self.two[j - 2] + 1);
                }
                self.row[j] = d;
                best = best.min(d);
            }
            if best > k {
                return;
            }
            std::mem::swap(&mut self.two, &mut self.one);
            std::mem::swap(&mut self.one, &mut self.row);
        }
        for (j, &d) in self.one.iter().enumerate().skip(m - k) {
            if d > 0 && d <= k {
                found(j, d);
            }
        }
    }
}

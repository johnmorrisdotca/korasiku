//! Python bindings for the Rust finder. Offsets count Unicode code points.

use std::cell::Cell;

use korasiku::{Edits, Options, Overlap, OwnedFinder};
use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use pyo3::types::PyString;

#[pyclass(frozen, get_all, eq, hash, module = "korasiku")]
#[derive(Clone, PartialEq, Eq, Hash)]
struct Match {
    term: String,
    index: usize,
    start: usize,
    end: usize,
    edits: usize,
}

#[pymethods]
impl Match {
    fn __repr__(&self, py: Python<'_>) -> PyResult<String> {
        let term = PyString::new(py, &self.term).repr()?;
        Ok(format!(
            "Match(term={term}, index={}, start={}, end={}, edits={})",
            self.index, self.start, self.end, self.edits
        ))
    }
}

#[pyclass(frozen, module = "korasiku._korasiku")]
struct NativeFinder {
    finder: OwnedFinder,
}

#[pymethods]
impl NativeFinder {
    #[new]
    #[allow(clippy::too_many_arguments)]
    fn new(
        py: Python<'_>,
        terms: Vec<String>,
        whole_words: bool,
        ignore_case: bool,
        ignore_accents: bool,
        plurals: bool,
        overlap: &str,
        edits: &Bound<'_, PyAny>,
        keep_capitals: bool,
    ) -> PyResult<Self> {
        let overlap = match overlap {
            "all" => Overlap::All,
            "longest" => Overlap::Longest,
            _ => return Err(PyValueError::new_err("korasiku: overlap must be 'longest' or 'all'")),
        };
        let build = |edits| {
            let options = Options { whole_words, ignore_case, ignore_accents, plurals, overlap, keep_capitals, edits };
            OwnedFinder::new(terms, options)
        };
        let result = if edits.is_callable() {
            // The crate stops on NaN. Keep the original exception and traceback for Python.
            let error = Cell::new(None);
            let limit = |term: &str| match edits.call1((term,)).and_then(|n| n.extract::<f64>()) {
                Ok(n) => n,
                Err(err) => {
                    error.set(Some(err));
                    f64::NAN
                }
            };
            let result = build(Edits::ByTerm(&limit));
            if let Some(err) = error.take() {
                return Err(err);
            }
            result
        } else if edits.is_instance_of::<PyString>() {
            py.detach(|| build(Edits::Auto))
        } else {
            let count = edits.extract()?;
            py.detach(|| build(Edits::Count(count)))
        };
        let finder = result.map_err(|err| PyValueError::new_err(err.to_string()))?;
        Ok(Self { finder })
    }

    fn find(&self, py: Python<'_>, text: &str) -> Vec<Match> {
        py.detach(|| {
            // Starts rise even for overlapping matches. Count each prefix only once.
            let mut byte = 0;
            let mut start = 0;
            self.finder
                .find(text)
                .into_iter()
                .map(|m| {
                    start += text[byte..m.start].chars().count();
                    byte = m.start;
                    Match {
                        term: m.term.to_owned(),
                        index: m.index,
                        start,
                        end: start + m.text().chars().count(),
                        edits: m.edits,
                    }
                })
                .collect()
        })
    }
}

#[pymodule]
fn _korasiku(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add("__version__", env!("CARGO_PKG_VERSION"))?;
    m.add_class::<Match>()?;
    m.add_class::<NativeFinder>()?;
    Ok(())
}

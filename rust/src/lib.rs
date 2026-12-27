//! Search a text for many terms, exactly or with typing mistakes.
//!
//! Build a finder once and reuse it. Match offsets are UTF-8 bytes in the original text.
//!
//! ```
//! use korasiku::{build, Edits, Options};
//!
//! let finder = build(&["Elizabeth", "Darcy"], Options { edits: Edits::Auto, ..Options::default() })?;
//! let found = finder.find("Elisabeth bowed to Darcy.");
//! assert_eq!((found[0].term, found[0].edits), ("Elizabeth", 1));
//! assert_eq!(found[1].text(), "Darcy");
//! # Ok::<(), korasiku::Error>(())
//! ```

mod fold;
mod list;
mod output;
mod search;
mod tables;
mod trie;
mod unicode;
mod verify;

#[cfg(test)]
mod reference;

use std::{fmt, ops::Range};

pub use output::{HighlightOptions, Part};

/// Which overlapping matches to report.
///
/// ```
/// use korasiku::{find_once, Options, Overlap};
/// let options = Options { overlap: Overlap::All, ..Options::default() };
/// assert_eq!(find_once("New York", &["York", "New York"], options)?.len(), 2);
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Overlap {
    /// Prefer exact matches, then the earliest start and longest stretch.
    /// A sufficiently long misspelling can take precedence over exact matches inside it.
    ///
    /// ```
    /// assert_eq!(korasiku::Overlap::default(), korasiku::Overlap::Longest);
    /// ```
    #[default]
    Longest,
    /// Keep every exact match and the best non-overlapping misspellings of each term.
    ///
    /// ```
    /// let options = korasiku::Options { overlap: korasiku::Overlap::All, ..Default::default() };
    /// assert_eq!(korasiku::find_once("New York", &["New York", "York"], options)?.len(), 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    All,
}

/// The maximum number of typing mistakes, always capped below half the term length.
///
/// ```
/// use korasiku::{build, Edits, Options};
/// let limit = |term: &str| if term == "Darcy" { 1.0 } else { 0.0 };
/// let options = Options { edits: Edits::ByTerm(&limit), ..Options::default() };
/// let finder = build(&["Darcy", "Bingley"], options)?;
/// assert_eq!(finder.find("Darcey and Bingly").len(), 1);
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Clone, Copy)]
pub enum Edits<'a> {
    /// A nonnegative number, rounded down. Zero means exact search.
    ///
    /// ```
    /// let options = korasiku::Options { edits: korasiku::Edits::Count(1.0), ..Default::default() };
    /// assert_eq!(korasiku::find_once("cta", &["cat"], options)?[0].edits, 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    Count(f64),
    /// Zero below seven characters, one from seven, two from ten. Spaces are excluded.
    ///
    /// ```
    /// let options = korasiku::Options { edits: korasiku::Edits::Auto, ..Default::default() };
    /// assert!(korasiku::find_once("Darcey", &["Darcy"], options)?.is_empty());
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    Auto,
    /// Called once for each distinct nonempty folded term, using its first spelling.
    ///
    /// ```
    /// let limit = |term: &str| if term.len() > 3 { 1.0 } else { 0.0 };
    /// let edits = korasiku::Edits::ByTerm(&limit);
    /// let options = korasiku::Options { edits, ..Default::default() };
    /// assert_eq!(korasiku::find_once("Darcey", &["Darcy"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    ByTerm(&'a dyn Fn(&str) -> f64),
}

/// How terms are compared with the text.
///
/// ```
/// use korasiku::{find_once, Options};
/// let options = Options { ignore_accents: true, plurals: true, ..Options::default() };
/// assert_eq!(find_once("two cafés", &["cafe"], options)?[0].text(), "cafés");
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Clone, Copy)]
pub struct Options<'a> {
    /// Require word edges in the original text. Default true.
    ///
    /// ```
    /// let options = korasiku::Options { whole_words: false, ..Default::default() };
    /// assert_eq!(korasiku::find_once("artist", &["art"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub whole_words: bool,
    /// Compare without regard to case. Default true.
    ///
    /// ```
    /// let options = korasiku::Options { ignore_case: false, ..Default::default() };
    /// assert_eq!(korasiku::find_once("CAT", &["cat"], options)?.len(), 0);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub ignore_case: bool,
    /// Remove accents in the supported combining mark ranges. Default false.
    ///
    /// ```
    /// let options = korasiku::Options { ignore_accents: true, ..Default::default() };
    /// assert_eq!(korasiku::find_once("café", &["cafe"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub ignore_accents: bool,
    /// Recognize English plural endings as exact matches. Default false.
    ///
    /// ```
    /// let options = korasiku::Options { plurals: true, ..Default::default() };
    /// assert_eq!(korasiku::find_once("cities", &["city"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub plurals: bool,
    /// How to choose overlapping matches. Default [Overlap::Longest].
    ///
    /// ```
    /// let options = korasiku::Options { overlap: korasiku::Overlap::All, ..Default::default() };
    /// assert_eq!(korasiku::find_once("New York", &["New York", "York"], options)?.len(), 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub overlap: Overlap,
    /// Typing mistakes allowed. Default [Edits::Count] with zero.
    ///
    /// ```
    /// let options = korasiku::Options { edits: korasiku::Edits::Count(1.0), ..Default::default() };
    /// assert_eq!(korasiku::find_once("cta", &["cat"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub edits: Edits<'a>,
    /// Keep a capitalized term from matching a lowercase start with edits. Default true.
    ///
    /// ```
    /// let options = korasiku::Options { keep_capitals: false, edits: korasiku::Edits::Count(1.0), ..Default::default() };
    /// assert_eq!(korasiku::find_once("quite", &["Quito"], options)?.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub keep_capitals: bool,
}

impl Default for Options<'_> {
    fn default() -> Self {
        Self {
            whole_words: true,
            ignore_case: true,
            ignore_accents: false,
            plurals: false,
            overlap: Overlap::Longest,
            edits: Edits::Count(0.0),
            keep_capitals: true,
        }
    }
}

/// An invalid edit limit or HTML name.
///
/// ```
/// use korasiku::{build, Edits, Error, Options};
/// let options = Options { edits: Edits::Count(-1.0), ..Options::default() };
/// assert!(matches!(build(&["cat"], options), Err(Error::Edits)));
/// ```
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Error {
    /// A negative or NaN edit limit.
    ///
    /// ```
    /// let options = korasiku::Options { edits: korasiku::Edits::Count(f64::NAN), ..Default::default() };
    /// assert!(matches!(korasiku::build(&["cat"], options), Err(korasiku::Error::Edits)));
    /// ```
    Edits,
    /// An invalid tag or attribute name.
    ///
    /// ```
    /// let finder = korasiku::build(&["cat"], Default::default())?;
    /// let style = korasiku::HighlightOptions { tag: "1bad", ..Default::default() };
    /// assert_eq!(finder.highlight_with("cat", style), Err(korasiku::Error::HtmlName));
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    HtmlName,
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self {
            Self::Edits => "korasiku: edits must be a number of 0 or more",
            Self::HtmlName => "korasiku: an element or attribute name must match [A-Za-z][A-Za-z0-9-]*",
        })
    }
}

impl std::error::Error for Error {}

/// One occurrence of a term, borrowing the original term and text.
///
/// ```
/// use korasiku::{find_once, Match, Options};
/// let found: Vec<Match<'_>> = find_once("a cat", &["cat"], Options::default())?;
/// let m = found[0];
/// assert_eq!((m.term, m.index, m.start, m.end, m.edits), ("cat", 0, 2, 5, 0));
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Clone, Copy, PartialEq, Eq)]
pub struct Match<'a> {
    /// The term as given, including its original spelling.
    ///
    /// ```
    /// let hits = korasiku::find_once("a cat", &["dog", "Cat"], Default::default())?;
    /// assert_eq!(hits[0].term, "Cat");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub term: &'a str,
    /// Its zero-based position in the list of terms.
    ///
    /// ```
    /// let hits = korasiku::find_once("a cat", &["dog", "Cat"], Default::default())?;
    /// assert_eq!(hits[0].index, 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub index: usize,
    /// First byte of the match.
    ///
    /// ```
    /// let hits = korasiku::find_once("a cat", &["dog", "Cat"], Default::default())?;
    /// assert_eq!(hits[0].start, 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub start: usize,
    /// Byte immediately after the match.
    ///
    /// ```
    /// let hits = korasiku::find_once("a cat", &["dog", "Cat"], Default::default())?;
    /// assert_eq!(hits[0].end, 5);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub end: usize,
    /// Number of edits, zero for an exact match.
    ///
    /// ```
    /// let hits = korasiku::find_once("a cat", &["dog", "Cat"], Default::default())?;
    /// assert_eq!(hits[0].edits, 0);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub edits: usize,
    before: &'a str,
    matched: &'a str,
}

impl fmt::Debug for Match<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Match")
            .field("term", &self.term)
            .field("index", &self.index)
            .field("start", &self.start)
            .field("end", &self.end)
            .field("edits", &self.edits)
            .finish()
    }
}

impl<'a> Match<'a> {
    /// The matched stretch of the original text.
    ///
    /// ```
    /// let found = korasiku::find_once("Straße", &["strasse"], Default::default())?;
    /// assert_eq!(found[0].text(), "Straße");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn text(&self) -> &'a str {
        self.matched
    }

    /// The same span in UTF-16 code units, counted on demand.
    ///
    /// ```
    /// let found = korasiku::find_once("😀猫", &["猫"], Default::default())?;
    /// assert_eq!(found[0].utf16(), 2..3);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn utf16(&self) -> Range<usize> {
        let start = self.before.encode_utf16().count();
        start..start + self.matched.encode_utf16().count()
    }

    /// The same span in Unicode code points, counted on demand.
    ///
    /// ```
    /// let found = korasiku::find_once("😀猫", &["猫"], Default::default())?;
    /// assert_eq!(found[0].characters(), 1..2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn characters(&self) -> Range<usize> {
        let start = self.before.chars().count();
        start..start + self.matched.chars().count()
    }
}

/// A prepared list of terms that can search many texts.
///
/// ```
/// let finder = korasiku::build(&["cat"], Default::default())?;
/// assert_eq!(finder.find("a cat").len(), 1);
/// assert!(finder.find("a dog").is_empty());
/// # Ok::<(), korasiku::Error>(())
/// ```
pub struct Finder<'a> {
    terms: Vec<&'a str>,
    search: Search,
}

struct Search {
    whole_words: bool,
    ignore_case: bool,
    ignore_accents: bool,
    overlap: Overlap,
    list: list::List,
}

impl Search {
    fn new(terms: &[&str], options: Options<'_>) -> Result<Self, Error> {
        let list = list::List::new(terms, options)?;
        // Keep only the settings needed at search time. The edit callback can be dropped.
        let Options { whole_words, ignore_case, ignore_accents, overlap, .. } = options;
        Ok(Self { whole_words, ignore_case, ignore_accents, overlap, list })
    }
}

/// A finder that owns its terms, for use across language boundaries.
///
/// ```
/// let finder = korasiku::OwnedFinder::new(vec!["Cat".into()], Default::default())?;
/// assert_eq!(finder.find("a cat")[0].term, "Cat");
/// # Ok::<(), korasiku::Error>(())
/// ```
pub struct OwnedFinder {
    terms: Vec<String>,
    search: Search,
}

impl OwnedFinder {
    /// Take ownership of the terms and prepare them once.
    ///
    /// ```
    /// let finder = korasiku::OwnedFinder::new(vec!["猫".into()], Default::default())?;
    /// assert_eq!(finder.find("猫と猫").len(), 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn new(terms: Vec<String>, options: Options<'_>) -> Result<Self, Error> {
        let borrowed: Vec<_> = terms.iter().map(String::as_str).collect();
        let search = Search::new(&borrowed, options)?;
        Ok(Self { terms, search })
    }

    /// Search the text, borrowing the terms from this finder.
    ///
    /// ```
    /// let finder = korasiku::OwnedFinder::new(vec!["cat".into()], Default::default())?;
    /// assert_eq!(finder.find("a cat")[0].text(), "cat");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn find<'s>(&'s self, text: &'s str) -> Vec<Match<'s>> {
        self.search.find(text, |index| &self.terms[index])
    }
}

/// Prepare the terms for reuse. Empty forms are ignored and the first spelling wins.
///
/// Returns [Error::Edits] if an edit limit is negative or NaN.
///
/// ```
/// let finder = korasiku::build(&["Cat", "cat", ""], Default::default())?;
/// assert_eq!(finder.find("CAT")[0].term, "Cat");
/// # Ok::<(), korasiku::Error>(())
/// ```
pub fn build<'a>(terms: &'a [impl AsRef<str>], options: Options<'_>) -> Result<Finder<'a>, Error> {
    let terms: Vec<_> = terms.iter().map(AsRef::as_ref).collect();
    let search = Search::new(&terms, options)?;
    Ok(Finder { terms, search })
}

/// Prepare a list and search one text.
///
/// ```
/// let found = korasiku::find_once("café", &["CAFÉ"], Default::default())?;
/// assert_eq!(found[0].start..found[0].end, 0..5);
/// # Ok::<(), korasiku::Error>(())
/// ```
pub fn find_once<'a>(
    text: &'a str,
    terms: &'a [impl AsRef<str>],
    options: Options<'_>,
) -> Result<Vec<Match<'a>>, Error> {
    Ok(build(terms, options)?.find(text))
}

impl<'a> Finder<'a> {
    /// Search the text, in order of start, longest first at the same start.
    ///
    /// ```
    /// let finder = korasiku::build(&["New York"], Default::default())?;
    /// assert_eq!(finder.find("new\nyork!")[0].text(), "new\nyork");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn find<'s>(&self, text: &'s str) -> Vec<Match<'s>>
    where
        'a: 's,
    {
        self.search.find(text, |index| self.terms[index])
    }
}

impl Search {
    fn find<'s>(&self, text: &'s str, term: impl Fn(usize) -> &'s str) -> Vec<Match<'s>> {
        if text.is_empty() || self.list.patterns.is_empty() {
            return Vec::new();
        }
        let options = Options {
            whole_words: self.whole_words,
            ignore_case: self.ignore_case,
            ignore_accents: self.ignore_accents,
            ..Options::default()
        };
        let source = fold::Folded::new(text, options);
        search::search(&self.list, text, &source, self.overlap)
            .into_iter()
            .map(|h| {
                let start = source.start(h.from).unwrap();
                let end = source.end(h.to).unwrap();
                Match {
                    term: term(h.index),
                    index: h.index,
                    start,
                    end,
                    edits: h.edits,
                    before: &text[..start],
                    matched: &text[start..end],
                }
            })
            .collect()
    }
}

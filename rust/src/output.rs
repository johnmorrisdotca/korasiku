use crate::{Error, Finder, Match};

/// A matched stretch or the text between matches.
///
/// ```
/// use korasiku::{build, Part};
/// let finder = build(&["cat"], Default::default())?;
/// let parts: Vec<Part<'_>> = finder.parts("a cat");
/// assert_eq!(parts.iter().map(|p| p.text).collect::<Vec<_>>(), ["a ", "cat"]);
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Debug, PartialEq, Eq)]
pub struct Part<'a> {
    /// Original text of the stretch.
    ///
    /// ```
    /// let parts = korasiku::build(&["cat"], Default::default())?.parts("a cat");
    /// assert_eq!(parts[1].text, "cat");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub text: &'a str,
    /// First byte of the stretch.
    ///
    /// ```
    /// let parts = korasiku::build(&["cat"], Default::default())?.parts("a cat");
    /// assert_eq!(parts[1].start, 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub start: usize,
    /// Byte immediately after the stretch.
    ///
    /// ```
    /// let parts = korasiku::build(&["cat"], Default::default())?.parts("a cat");
    /// assert_eq!(parts[1].end, 5);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub end: usize,
    /// All matches in this stretch, empty for plain text.
    ///
    /// ```
    /// let parts = korasiku::build(&["cat"], Default::default())?.parts("a cat");
    /// assert_eq!(parts[1].matches.len(), 1);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub matches: Vec<Match<'a>>,
}

type Attributes<'a> = &'a dyn Fn(&Match<'_>) -> Vec<(String, String)>;

/// HTML formatting for matched stretches.
///
/// ```
/// use korasiku::{build, HighlightOptions};
/// let finder = build(&["cat"], Default::default())?;
/// let options = HighlightOptions { tag: "b", class_name: Some("term"), ..Default::default() };
/// assert_eq!(finder.highlight_with("a cat", options)?, "a <b class=\"term\">cat</b>");
/// # Ok::<(), korasiku::Error>(())
/// ```
#[derive(Clone, Copy)]
pub struct HighlightOptions<'a> {
    /// Element around a matched stretch. Default "mark".
    ///
    /// ```
    /// let style = korasiku::HighlightOptions { tag: "em", ..Default::default() };
    /// assert_eq!(korasiku::build(&["cat"], Default::default())?.highlight_with("cat", style)?, "<em>cat</em>");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub tag: &'a str,
    /// Optional value of the class attribute.
    ///
    /// ```
    /// let style = korasiku::HighlightOptions { class_name: Some("hit"), ..Default::default() };
    /// let finder = korasiku::build(&["cat"], Default::default())?;
    /// assert_eq!(finder.highlight_with("cat", style)?, "<mark class=\"hit\">cat</mark>");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub class_name: Option<&'a str>,
    /// Additional name and value pairs for the first match in each stretch.
    ///
    /// ```
    /// let attrs = |m: &korasiku::Match<'_>| vec![("title".into(), m.term.into())];
    /// let style = korasiku::HighlightOptions { attributes: Some(&attrs), ..Default::default() };
    /// let finder = korasiku::build(&["Cat"], Default::default())?;
    /// assert_eq!(finder.highlight_with("cat", style)?, "<mark title=\"Cat\">cat</mark>");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub attributes: Option<Attributes<'a>>,
}

impl Default for HighlightOptions<'_> {
    fn default() -> Self {
        Self { tag: "mark", class_name: None, attributes: None }
    }
}

fn escape(out: &mut String, text: &str) {
    for c in text.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&#39;"),
            _ => out.push(c),
        }
    }
}

fn name(s: &str) -> Result<(), Error> {
    let mut bytes = s.bytes();
    if bytes.next().is_some_and(|b| b.is_ascii_alphabetic()) && bytes.all(|b| b.is_ascii_alphanumeric() || b == b'-') {
        Ok(())
    } else {
        Err(Error::HtmlName)
    }
}

fn attribute(out: &mut String, key: &str, value: &str) {
    out.push(' ');
    out.push_str(key);
    out.push_str("=\"");
    escape(out, value);
    out.push('"');
}

impl<'a> Finder<'a> {
    /// Split the entire text into stretches. Overlapping matches share a stretch.
    ///
    /// ```
    /// use korasiku::{build, Options, Overlap};
    /// let finder = build(&["New York", "York"], Options { overlap: Overlap::All, ..Default::default() })?;
    /// let parts = finder.parts("in New York");
    /// assert_eq!(parts[1].matches.len(), 2);
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn parts<'s>(&self, text: &'s str) -> Vec<Part<'s>>
    where
        'a: 's,
    {
        let mut parts = Vec::new();
        let mut matches = self.find(text).into_iter().peekable();
        let mut done = 0;
        while let Some(first) = matches.next() {
            let start = first.start;
            if done < start {
                parts.push(Part { text: &text[done..start], start: done, end: start, matches: Vec::new() });
            }
            let mut end = first.end;
            let mut inside = vec![first];
            while matches.peek().is_some_and(|m| m.start < end) {
                let m = matches.next().unwrap();
                end = end.max(m.end);
                inside.push(m);
            }
            parts.push(Part { text: &text[start..end], start, end, matches: inside });
            done = end;
        }
        if done < text.len() {
            parts.push(Part { text: &text[done..], start: done, end: text.len(), matches: Vec::new() });
        }
        parts
    }

    /// Replace each match with the same string, skipping matches that start inside an earlier replacement.
    ///
    /// ```
    /// let finder = korasiku::build(&["cat"], Default::default())?;
    /// assert_eq!(finder.replace("a cat", "dog"), "a dog");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn replace(&self, text: &str, by: &str) -> String {
        self.replace_with(text, |_, _| by)
    }

    /// Replace each match using the term and the original matched text.
    ///
    /// ```
    /// let finder = korasiku::build(&["NYC"], Default::default())?;
    /// assert_eq!(finder.replace_with("nyc!", |m, _| m.term), "NYC!");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn replace_with<'s, S: AsRef<str>>(&self, text: &'s str, mut by: impl FnMut(Match<'s>, &'s str) -> S) -> String
    where
        'a: 's,
    {
        let mut out = String::with_capacity(text.len());
        let mut done = 0;
        for m in self.find(text) {
            if m.start >= done {
                out.push_str(&text[done..m.start]);
                out.push_str(by(m, m.text()).as_ref());
                done = m.end;
            }
        }
        out.push_str(&text[done..]);
        out
    }

    /// Escape the text as HTML and wrap each matched stretch in a mark element.
    ///
    /// ```
    /// let finder = korasiku::build(&["cat"], Default::default())?;
    /// assert_eq!(finder.highlight("<cat>"), "&lt;<mark>cat</mark>&gt;");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn highlight(&self, text: &str) -> String {
        self.highlight_with(text, HighlightOptions::default()).expect("valid default tag")
    }

    /// Highlight with a custom element and attributes. Invalid names return [Error::HtmlName].
    ///
    /// ```
    /// use korasiku::{build, HighlightOptions};
    /// let finder = build(&["cat"], Default::default())?;
    /// let attrs = |m: &korasiku::Match<'_>| vec![("data-index".into(), m.index.to_string())];
    /// let options = HighlightOptions { attributes: Some(&attrs), ..Default::default() };
    /// assert_eq!(finder.highlight_with("cat", options)?, "<mark data-index=\"0\">cat</mark>");
    /// # Ok::<(), korasiku::Error>(())
    /// ```
    pub fn highlight_with(&self, text: &str, options: HighlightOptions<'_>) -> Result<String, Error> {
        name(options.tag)?;
        let mut out = String::with_capacity(text.len());
        for part in self.parts(text) {
            let Some(first) = part.matches.first() else {
                escape(&mut out, part.text);
                continue;
            };
            out.push('<');
            out.push_str(options.tag);
            let mut attrs = Vec::new();
            if let Some(class) = options.class_name.filter(|s| !s.is_empty()) {
                attrs.push(("class".to_owned(), class.to_owned()));
            }
            if let Some(extra) = options.attributes {
                for (key, value) in extra(first) {
                    name(&key)?;
                    if let Some((_, old)) = attrs.iter_mut().find(|(k, _)| *k == key) {
                        *old = value;
                    } else {
                        attrs.push((key, value));
                    }
                }
            }
            for (key, value) in attrs {
                attribute(&mut out, &key, &value);
            }
            out.push('>');
            escape(&mut out, part.text);
            out.push_str("</");
            out.push_str(options.tag);
            out.push('>');
        }
        Ok(out)
    }
}

//! Public entry points and edge cases.

use korasiku::{build, find_once, Edits, Error, HighlightOptions, Match, Options, Overlap};

#[test]
fn overlapping_parts_and_replacements() {
    let options = Options { overlap: Overlap::All, ..Default::default() };
    let finder = build(&["New York", "York City", "City Hall"], options).unwrap();
    let text = "to new\nYork City Hall!";
    let parts = finder.parts(text);
    assert_eq!(parts.iter().map(|p| p.text).collect::<Vec<_>>(), ["to ", "new\nYork City Hall", "!"]);
    assert_eq!(parts[1].matches.len(), 3);
    for part in parts {
        assert_eq!(part.text, &text[part.start..part.end]);
    }
    assert_eq!(finder.replace(text, "x"), "to x x!");
    assert_eq!(
        finder.replace_with(text, |m, s| format!("[{}={s}]", m.term)),
        "to [New York=new\nYork] [City Hall=City Hall]!"
    );
    assert_eq!(finder.highlight(text), "to <mark>new\nYork City Hall</mark>!");
    assert!(finder.parts("").is_empty());
}

#[test]
fn exact_plural_blocks_an_overlapping_typo_of_the_same_term() {
    let options = Options {
        whole_words: false,
        plurals: true,
        overlap: Overlap::All,
        edits: Edits::Count(1.0),
        ..Default::default()
    };
    let found = find_once("sababsaxab", &["sabab"], options).unwrap();
    assert_eq!(found.iter().map(Match::text).collect::<Vec<_>>(), ["sababs", "sabab"]);
}

#[test]
fn escaping_and_html_names() {
    let finder = build(&["cat"], Default::default()).unwrap();
    assert_eq!(
        finder.highlight("<b a=\"1\">cat</b> & 'x'"),
        "&lt;b a=&quot;1&quot;&gt;<mark>cat</mark>&lt;/b&gt; &amp; &#39;x&#39;"
    );
    let attrs = |m: &Match<'_>| vec![("data-index".into(), m.index.to_string()), ("class".into(), "x&\"".into())];
    let options = HighlightOptions { tag: "a", class_name: Some("old"), attributes: Some(&attrs) };
    assert_eq!(finder.highlight_with("Cat", options).unwrap(), "<a class=\"x&amp;&quot;\" data-index=\"0\">Cat</a>");
    for tag in ["", "9a", "a b", "<b>", "a\n", "猫", "a_b"] {
        assert_eq!(finder.highlight_with("", HighlightOptions { tag, ..options }), Err(Error::HtmlName));
    }
    let bad = |_: &Match<'_>| vec![("a>".into(), "x".into())];
    assert_eq!(
        finder.highlight_with("cat", HighlightOptions { attributes: Some(&bad), ..options }),
        Err(Error::HtmlName)
    );
}

#[test]
fn limits_and_ownership() {
    for n in [f64::NAN, -1.0, f64::NEG_INFINITY] {
        let options = Options { edits: Edits::Count(n), ..Default::default() };
        assert!(matches!(build(&[""], options), Err(Error::Edits)));
        let by_term = |_: &str| n;
        assert!(matches!(build(&["cat"], Options { edits: Edits::ByTerm(&by_term), ..options }), Err(Error::Edits)));
    }
    let terms = ["", " ", "\u{ad}", "Darcy", "darcy", "cat", "cats"];
    let finder = {
        let by_term = |s: &str| match s {
            "Darcy" => 1.9,
            "cat" | "cats" => 0.0,
            _ => panic!("unexpected term {s:?}"),
        };
        build(&terms, Options { edits: Edits::ByTerm(&by_term), plurals: true, ..Default::default() }).unwrap()
    };
    let found = finder.find("Darcey cats");
    assert_eq!(found.iter().map(|m| (m.index, m.edits)).collect::<Vec<_>>(), [(3, 1), (6, 0)]);
    assert!(finder.find("darcYx").is_empty());
    assert!(build(&[] as &[&str], Default::default()).unwrap().find("text").is_empty());
    let options = Options { edits: Edits::Count(f64::INFINITY), ..Default::default() };
    assert!(find_once("ab", &["ac"], options).unwrap().is_empty());
}

#[test]
fn original_boundaries_and_offsets() {
    let input = "😀 🇯🇵 👩🏽\u{200d}💻 ﾊﾞ カ\u{3099} e\u{301} Straße\u{ad}.";
    let terms = ["😀", "🇯🇵", "👩🏽\u{200d}💻", "バ", "ガ", "é", "strasse", "s", "👩", "🇯"];
    let options = Options { whole_words: false, overlap: Overlap::All, ..Default::default() };
    let hits = find_once(input, &terms, options).unwrap();
    let expected = ["😀", "🇯🇵", "👩🏽\u{200d}💻", "ﾊﾞ", "カ\u{3099}", "e\u{301}", "Straße", "S"];
    assert_eq!(hits.iter().map(Match::text).collect::<Vec<_>>(), expected);
    for m in hits {
        let before = &input[..m.start];
        assert_eq!(m.characters().start, before.chars().count());
        assert_eq!(m.utf16().start, before.encode_utf16().count());
        assert_eq!(m.text(), &input[m.start..m.end]);
    }
    let finder = build(&["cat", "fish", "catfish"], Default::default()).unwrap();
    assert_eq!(finder.find("cat\u{ad}fish\u{ad}.")[0].text(), "cat\u{ad}fish");
    assert!(finder.find(&"\u{ad}".repeat(100_000)).is_empty());
}

#[test]
fn unicode_case_and_normalization() {
    let terms = ["i\u{307}", "σσ", "ᾀ", "한", "가", "a\u{323}\u{301}", "ガ", "k", "ffi", "ß"];
    let text = "İ ςσ ᾈ 한 가 á\u{323} ｶﾞ K ﬃ SS";
    let found = find_once(text, &terms, Default::default()).unwrap();
    assert_eq!(found.iter().map(|m| m.index).collect::<Vec<_>>(), (0..terms.len()).collect::<Vec<_>>());
    let options = Options { ignore_case: false, ..Default::default() };
    assert!(find_once("Ａ\u{30a}", &["Å"], options).unwrap().len() == 1);
    assert!(find_once("ⓐ", &["a"], Default::default()).unwrap().is_empty());
    assert!(find_once("a\u{301}\u{323}", &["a\u{323}\u{301}"], Default::default()).unwrap().len() == 1);
}

#[test]
fn large_inputs() {
    let terms: Vec<_> = (0..100_000).map(|i| format!("name{i}x")).collect();
    let finder = build(&terms, Default::default()).unwrap();
    let found = finder.find("name0x, name99999x and name100000x");
    assert_eq!(found.iter().map(|m| m.index).collect::<Vec<_>>(), [0, 99999]);
    let term = "ab".repeat(50_000);
    let long = [term.as_str()];
    let finder = build(&long, Options { edits: Edits::Count(1.0), ..Default::default() }).unwrap();
    assert_eq!(finder.find(&term)[0].edits, 0);
    assert_eq!(finder.find(&term[1..])[0].edits, 1);
    let finder = build(&["cat"], Default::default()).unwrap();
    assert_eq!(finder.find(&"cat ".repeat(250_000)).len(), 250_000);
    let marks = format!("a{} cat", "\u{301}\u{323}".repeat(100_000));
    assert_eq!(finder.find(&marks)[0].text(), "cat");
    let text = "Elizabteh walked. ".repeat(2_000);
    let finder = build(&["Elizabeth"], Options { edits: Edits::Count(2.0), ..Default::default() }).unwrap();
    assert_eq!(finder.find(&text).len(), 2_000);
}

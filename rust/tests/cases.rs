//! The shared port cases. This reader only needs the schema in test/cases.json.

use korasiku::{find_once, Edits, Options, Overlap};

struct Reader<'a>(&'a str);

impl Reader<'_> {
    fn eat(&mut self, token: &str) -> bool {
        if let Some(rest) = self.0.trim_start().strip_prefix(token) {
            self.0 = rest;
            true
        } else {
            false
        }
    }

    fn expect(&mut self, token: &str) {
        assert!(self.eat(token), "expected {token} at {}", self.0.chars().take(60).collect::<String>());
    }

    fn key(&mut self, name: &str) {
        assert_eq!(self.string(), name);
        self.expect(":");
    }

    fn string(&mut self) -> String {
        self.expect("\"");
        let mut out = String::new();
        loop {
            let n = self.0.find(['"', '\\']).unwrap();
            out.push_str(&self.0[..n]);
            let quote = self.0.as_bytes()[n] == b'"';
            self.0 = &self.0[n + 1..];
            if quote {
                return out;
            }
            let escape = self.0.as_bytes()[0];
            self.0 = &self.0[1..];
            out.push(match escape {
                b'"' | b'/' | b'\\' => escape as char,
                b'n' => '\n',
                b'r' => '\r',
                b't' => '\t',
                b'b' => '\u{8}',
                b'f' => '\u{c}',
                b'u' => {
                    let code = u32::from_str_radix(&self.0[..4], 16).unwrap();
                    self.0 = &self.0[4..];
                    char::from_u32(code).unwrap()
                }
                _ => panic!("invalid escape"),
            });
        }
    }

    fn number(&mut self) -> usize {
        let s = self.0.trim_start();
        let n = s.bytes().take_while(u8::is_ascii_digit).count();
        self.0 = &s[n..];
        s[..n].parse().unwrap()
    }

    fn boolean(&mut self) -> bool {
        if self.eat("true") {
            return true;
        }
        self.expect("false");
        false
    }

    fn array<T>(&mut self, mut read: impl FnMut(&mut Self) -> T) -> Vec<T> {
        self.expect("[");
        let mut items = Vec::new();
        if !self.eat("]") {
            loop {
                items.push(read(self));
                if self.eat("]") {
                    break;
                }
                self.expect(",");
            }
        }
        items
    }

    fn options(&mut self) -> Options<'static> {
        let mut options = Options::default();
        self.expect("{");
        while !self.eat("}") {
            let key = self.string();
            self.expect(":");
            match key.as_str() {
                "wholeWords" => options.whole_words = self.boolean(),
                "ignoreCase" => options.ignore_case = self.boolean(),
                "ignoreAccents" => options.ignore_accents = self.boolean(),
                "plurals" => options.plurals = self.boolean(),
                "keepCapitals" => options.keep_capitals = self.boolean(),
                "edits" => {
                    options.edits = if self.eat("\"auto\"") { Edits::Auto } else { Edits::Count(self.number() as f64) }
                }
                "overlap" => {
                    options.overlap = match self.string().as_str() {
                        "all" => Overlap::All,
                        "longest" => Overlap::Longest,
                        value => panic!("unknown overlap {value}"),
                    }
                }
                _ => panic!("unknown option {key}"),
            }
            if !self.eat(",") {
                self.expect("}");
                break;
            }
        }
        options
    }

    fn span(&mut self, name: &str) -> std::ops::Range<usize> {
        self.expect(",");
        self.key(name);
        self.expect("[");
        let start = self.number();
        self.expect(",");
        let end = self.number();
        self.expect("]");
        start..end
    }

    fn case(&mut self) {
        self.expect("{");
        self.key("name");
        let name = self.string();
        self.expect(",");
        self.key("terms");
        let terms = self.array(Self::string);
        self.expect(",");
        self.key("options");
        let options = self.options();
        self.expect(",");
        self.key("text");
        let text = self.string();
        self.expect(",");
        self.key("matches");
        let found = find_once(&text, &terms, options).unwrap();
        let mut matches = found.iter();
        self.array(|r| {
            r.expect("{");
            r.key("index");
            let index = r.number();
            r.expect(",");
            r.key("edits");
            let edits = r.number();
            r.expect(",");
            r.key("text");
            let matched = r.string();
            let utf16 = r.span("utf16");
            let bytes = r.span("bytes");
            let characters = r.span("characters");
            r.expect("}");
            let m = matches.next().unwrap_or_else(|| panic!("{name}: missing {matched:?}, got {found:?}"));
            assert_eq!(m.index, index, "{name}");
            assert_eq!(m.term, terms[index], "{name}");
            assert_eq!(m.edits, edits, "{name}");
            assert_eq!(m.start..m.end, bytes, "{name}");
            assert_eq!(m.text(), matched, "{name}");
            assert_eq!(text[m.start..m.end], matched, "{name}");
            assert_eq!(m.utf16(), utf16, "{name}");
            assert_eq!(m.characters(), characters, "{name}");
        });
        assert!(matches.next().is_none(), "{name}: extra matches {found:?}");
        self.expect("}");
    }
}

#[test]
fn shared_port_cases() {
    let mut reader = Reader(include_str!("../../test/cases.json"));
    let cases = reader.array(Reader::case);
    assert!(reader.0.trim().is_empty());
    assert!(cases.len() >= 1259);
}

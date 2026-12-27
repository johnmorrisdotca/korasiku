#include <korasiku.hpp>

#include <charconv>
#include <cstdio>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <iterator>
#include <sstream>
#include <stdexcept>

namespace {
using namespace korasiku;

void require(bool ok, const std::string &message) {
    if (!ok) throw std::runtime_error(message);
}

struct Expected {
    std::size_t index, edits;
    Span bytes, utf16, characters;
    std::string text;
};

void compare(const std::string &name, const std::vector<std::string> &terms, const std::string &text,
             const std::vector<Match> &found, const std::vector<Expected> &expected) {
    if (found.size() == expected.size()) {
        std::size_t i = 0;
        for (; i < found.size(); ++i) {
            const auto &m = found[i];
            const auto &e = expected[i];
            if (m.index != e.index || m.term != terms.at(e.index) || m.edits != e.edits ||
                Span{m.start, m.end} != e.bytes || m.utf16() != e.utf16 || m.characters() != e.characters ||
                m.text() != e.text)
                break;
        }
        if (i == found.size()) return;
    }
    std::cerr << name << " in [" << text << "]\n";
    for (const auto &term : terms) std::cerr << " term [" << term << "]\n";
    for (const auto &e : expected)
        std::cerr << "expected " << e.index << " " << e.bytes.first << " " << e.bytes.second << " " << e.edits << "\n";
    for (const auto &m : found)
        std::cerr << "found " << m.index << " " << m.start << " " << m.end << " " << m.edits << "\n";
    throw std::runtime_error("match differs");
}

// Read the schema emitted by scripts/port-cases.mjs. The JSON writer uses
// literal UTF-8 for printable characters and escapes quotes and controls.
class Reader {
    std::string_view rest;

    bool eat(std::string_view token) {
        const auto pos = rest.find_first_not_of(" \t\r\n");
        if (pos == rest.npos) return false;
        rest.remove_prefix(pos);
        if (rest.substr(0, token.size()) != token) return false;
        rest.remove_prefix(token.size());
        return true;
    }

    void expect(std::string_view token) {
        if (!eat(token))
            throw std::runtime_error("expected " + std::string(token) + " near " + std::string(rest.substr(0, 50)));
    }

    std::string string() {
        expect("\"");
        std::string out;
        while (!rest.empty()) {
            const auto c = rest.front();
            rest.remove_prefix(1);
            if (c == '"') return out;
            if (c != '\\') {
                out += c;
                continue;
            }
            if (rest.empty()) break;
            constexpr std::string_view escapes = "\"\\/bfnrt";
            const auto i = escapes.find(rest.front());
            require(i != escapes.npos, "unexpected escape");
            out += "\"\\/\b\f\n\r\t"[i];
            rest.remove_prefix(1);
        }
        throw std::runtime_error("unfinished string");
    }

    void key(std::string_view name) {
        require(string() == name, "expected " + std::string(name));
        expect(":");
    }

    std::size_t number() {
        const auto pos = rest.find_first_not_of(" \t\r\n");
        if (pos == rest.npos) throw std::runtime_error("missing number");
        rest.remove_prefix(pos);
        std::size_t n = 0;
        const auto result = std::from_chars(rest.data(), rest.data() + rest.size(), n);
        require(result.ec == std::errc{}, "invalid number");
        rest.remove_prefix(static_cast<std::size_t>(result.ptr - rest.data()));
        return n;
    }

    bool boolean() {
        if (eat("true")) return true;
        expect("false");
        return false;
    }

    template <class Read> void array(Read read) {
        expect("[");
        if (eat("]")) return;
        do read();
        while (eat(","));
        expect("]");
    }

    Options options() {
        Options settings;
        expect("{");
        if (eat("}")) return settings;
        do {
            const auto name = string();
            expect(":");
            if (name == "wholeWords")
                settings.whole_words = boolean();
            else if (name == "ignoreCase")
                settings.ignore_case = boolean();
            else if (name == "ignoreAccents")
                settings.ignore_accents = boolean();
            else if (name == "plurals")
                settings.plurals = boolean();
            else if (name == "keepCapitals")
                settings.keep_capitals = boolean();
            else if (name == "edits")
                settings.edits = eat("\"auto\"") ? Edits::automatic() : Edits(static_cast<double>(number()));
            else if (name == "overlap") {
                if (eat("\"all\""))
                    settings.overlap = Overlap::all;
                else
                    expect("\"longest\"");
            } else
                throw std::runtime_error("unknown option " + name);
        } while (eat(","));
        expect("}");
        return settings;
    }

    Span span(std::string_view name) {
        expect(",");
        key(name);
        expect("[");
        const auto start = number();
        expect(",");
        const auto end = number();
        expect("]");
        return {start, end};
    }

    Expected match() {
        expect("{");
        key("index");
        const auto index = number();
        expect(",");
        key("edits");
        const auto edits = number();
        expect(",");
        key("text");
        const auto text = string();
        const auto utf16 = span("utf16");
        const auto bytes = span("bytes");
        const auto characters = span("characters");
        Expected m{index, edits, bytes, utf16, characters, text};
        expect("}");
        return m;
    }

  public:
    explicit Reader(std::string_view input) : rest(input) {}

    void run() {
        std::size_t cases = 0, matches = 0;
        array([&] {
            expect("{");
            key("name");
            const auto name = string();
            expect(",");
            key("terms");
            std::vector<std::string> terms;
            array([&] { terms.push_back(string()); });
            expect(",");
            key("options");
            const auto settings = options();
            expect(",");
            key("text");
            const auto text = string();
            expect(",");
            key("matches");
            std::vector<Expected> expected;
            array([&] { expected.push_back(match()); });
            expect("}");
            compare(name, terms, text, find_once(text, terms, settings), expected);
            ++cases;
            matches += expected.size();
        });
        require(rest.find_first_not_of(" \t\r\n") == rest.npos, "trailing data");
        require(cases > 0, "empty case file");
        std::cout << cases << " shared cases, " << matches << " matches\n";
    }
};

void random_cases(const char *path) {
    std::ifstream file(path, std::ios::binary);
    require(file.good(), "missing random.txt");
    std::string line;
    std::size_t cases = 0, matches = 0;
    std::vector<std::string> terms;
    auto finder = build({});
    while (std::getline(file, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        std::istringstream row(line);
        if (row.peek() == '#') {
            std::string flags, overlap, edits;
            row >> flags >> overlap >> edits;
            require(flags.size() == 6 && flags.find_first_not_of("01", 1) == flags.npos, "bad flags");
            Options options;
            options.whole_words = flags[1] == '1';
            options.ignore_case = flags[2] == '1';
            options.ignore_accents = flags[3] == '1';
            options.plurals = flags[4] == '1';
            options.keep_capitals = flags[5] == '1';
            require(overlap == "all" || overlap == "longest", "bad overlap");
            options.overlap = overlap == "all" ? Overlap::all : Overlap::longest;
            options.edits = edits == "auto" ? Edits::automatic() : Edits(std::stod(edits));
            terms.clear();
            std::string term;
            while (row >> std::quoted(term)) terms.push_back(term);
            require(!terms.empty(), "missing terms");
            finder = build(terms, options);
            continue;
        }
        std::string text;
        require(static_cast<bool>(row >> std::quoted(text)), "bad text");
        std::vector<Expected> expected;
        while (row.peek() != EOF) {
            Expected e{};
            row >> e.index >> e.edits >> e.bytes.first >> e.bytes.second >> e.utf16.first >> e.utf16.second >>
                e.characters.first >> e.characters.second;
            require(!row.fail(), "bad expected match");
            e.text = text.substr(e.bytes.first, e.bytes.second - e.bytes.first);
            expected.push_back(std::move(e));
            if (row.peek() == '\t') row.get();
        }
        compare("random " + std::to_string(++cases), terms, text, finder.find(text), expected);
        matches += expected.size();
    }
    require(cases == 20000, "expected 20,000 random inputs");
    std::cout << cases << " random inputs, " << matches << " matches\n";
}
} // namespace

void cases(const char *shared, const char *random) {
    std::ifstream file(shared, std::ios::binary);
    require(file.good(), "missing cases.json");
    const std::string input(std::istreambuf_iterator<char>(file), {});
    Reader(input).run();
    random_cases(random);
}

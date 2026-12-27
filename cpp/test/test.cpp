#include <korasiku.hpp>

#include <future>
#include <iostream>
#include <limits>
#include <stdexcept>

void cases(const char *shared, const char *random);

namespace {
using namespace korasiku;

#define CHECK(condition)                                                                                               \
    do {                                                                                                               \
        if (!(condition)) throw std::runtime_error("line " + std::to_string(__LINE__) + ": " #condition);              \
    } while (false)

template <class Call> void rejects(Call call) {
    try {
        call();
    } catch (const std::invalid_argument &error) {
        CHECK(std::string_view(error.what()).substr(0, 10) == "korasiku: ");
        return;
    }
    throw std::runtime_error("expected invalid_argument");
}

void output() {
    Options options;
    options.overlap = Overlap::all;
    const auto finder = build({"New York", "York City", "City Hall"}, options);
    const std::string text = "to new\nYork City Hall!";
    const auto parts = finder.parts(text);
    CHECK(parts.size() == 3 && parts[1].matches.size() == 3);
    CHECK(parts[0].matches.empty() && parts[2].matches.empty());
    for (const auto &part : parts) CHECK(part.text == text.substr(part.start, part.end - part.start));
    CHECK(finder.replace(text, "x") == "to x x!");
    CHECK(finder.replace(text, [](const Match &m, std::string_view s) {
        return "[" + m.term + "=" + std::string(s) + "]";
    }) == "to [New York=new\nYork] [City Hall=City Hall]!");
    CHECK(finder.highlight(text) == "to <mark>new\nYork City Hall</mark>!");
    CHECK(finder.parts("").empty());
    CHECK(build({"a", "b"}, options).parts("a b").size() == 3);
    options.whole_words = false;
    CHECK(build({"a", "b"}, options).parts("ab").size() == 2);

    const auto cat = build({"Cat"});
    CHECK(cat.highlight("<b a=\"1\">cat</b> & 'x'") ==
          "&lt;b a=&quot;1&quot;&gt;<mark>cat</mark>&lt;/b&gt; &amp; &#39;x&#39;");
    HighlightOptions style;
    style.tag = "a";
    style.class_name = "old";
    style.attributes = [](const Match &m) {
        return Attributes{{"data-index", std::to_string(m.index)}, {"class", "x&\""}};
    };
    CHECK(cat.highlight("Cat", style) == "<a class=\"x&amp;&quot;\" data-index=\"0\">Cat</a>");
    for (const auto tag : {"", "9a", "a b", "<b>", "a\n", "猫", "a_b"}) {
        style.tag = tag;
        rejects([&] { cat.highlight("", style); });
    }
    style.tag = "mark";
    style.attributes = [](const Match &) { return Attributes{{"x>", ""}}; };
    rejects([&] { cat.highlight("cat", style); });
}

void settings() {
    Options options;
    for (const auto n : {-1.0, -std::numeric_limits<double>::infinity(), std::numeric_limits<double>::quiet_NaN()}) {
        options.edits = n;
        rejects([&] { build({}, options); });
        options.edits = Edits::by_term([n](std::string_view) { return n; });
        rejects([&] { build({"cat"}, options); });
    }
    options.edits = std::numeric_limits<double>::infinity();
    CHECK(find_once("ac", {"ab"}, options).empty());
    options.overlap = static_cast<Overlap>(99);
    rejects([&] { build({}, options); });
    options = {};
    options.plurals = true;
    const auto finder = [&] {
        std::vector<std::string> terms{"", " ", "\u00ad", "Darcy", "darcy", "cat", "cats"};
        std::vector<std::string> calls;
        options.edits = Edits::by_term([&](std::string_view t) {
            calls.emplace_back(t);
            return t == "Darcy" ? 1.9 : 0.0;
        });
        auto ready = build(terms, options);
        CHECK(calls == std::vector<std::string>({"Darcy", "cat", "cats"}));
        return ready;
    }();
    const auto found = finder.find("Darcey cats");
    CHECK(found.size() == 2 && found[0].index == 3 && found[0].edits == 1 && found[1].index == 6);
    CHECK(finder.find("darcey").empty());
    CHECK(find_once("a cat", {"Cat"}).at(0).term == "Cat");
    CHECK(build({}).find("text").empty());
}

void unicode() {
    const std::string text = "😀 🇯🇵 👩🏽‍💻 ﾊﾞ カ\u3099 e\u0301 Straße\u00ad.";
    Options options;
    options.whole_words = false;
    options.overlap = Overlap::all;
    const auto hits =
        find_once(text, {"😀", "🇯🇵", "👩🏽‍💻", "バ", "ガ", "é", "strasse", "s", "👩", "🇯"}, options);
    const std::vector<std::string_view> expected{"😀",       "🇯🇵",      "👩🏽‍💻", "ﾊﾞ",
                                                 "カ\u3099", "e\u0301", "Straße",          "S"};
    CHECK(hits.size() == expected.size());
    for (std::size_t i = 0; i < hits.size(); ++i) {
        CHECK(hits[i].text() == expected[i]);
        CHECK(hits[i].text().data() == text.data() + hits[i].start);
    }
    CHECK(hits[2].utf16() == Span(8, 15) && hits[2].characters() == Span(5, 9));
    const auto folded = find_once("İ ςσ ᾈ 한 가 á\u0323 ｶﾞ K ﬃ SS",
                                  {"i\u0307", "σσ", "ᾀ", "한", "가", "a\u0323\u0301", "ガ", "k", "ffi", "ß"});
    CHECK(folded.size() == 10);
    for (std::size_t i = 0; i < folded.size(); ++i) CHECK(folded[i].index == i);
    CHECK(find_once("Ａ\u030a", {"Å"}).size() == 1);
    CHECK(find_once("ⓐ", {"a"}).empty());
    CHECK(find_once("a\u0301\u0323", {"a\u0323\u0301"}).size() == 1);
    CHECK(find_once("cat\u00adfish\u00ad.", {"catfish"}).at(0).text() == "cat\u00adfish");
    // The accent keeps the original end inside a word even when it folds away.
    Options accents;
    accents.ignore_accents = true;
    accents.edits = 1;
    CHECK(find_once("abx\u00ad\u0300", {"abx"}, accents).empty());
    CHECK(find_once("abx\u00ad\u0300", {"abc"}, accents).empty());
    const std::string zero("a\0b", 3);
    CHECK(find_once(zero, {zero}).at(0).text() == zero);
    CHECK(find_once("\xf4\x8f\xbf\xbf", {"\xf4\x8f\xbf\xbf"}).size() == 1);
    CHECK(find_once(std::string_view{}, {"a"}).empty());
}

void bad_utf8() {
    const auto finder = build({"cat"});
    for (const std::string bad : {"\x80", "\xbf", "\xc0\x80", "\xc1\xbf", "\xc2", "\xc2x", "\xe2\x82", "\xe0\x9f\xbf",
                                  "\xed\xa0\x80", "\xed\xbf\xbf", "\xf0\x80\x80\x80", "\xf0\x9f\x92",
                                  "\xf4\x90\x80\x80", "\xf5\x80\x80\x80", "\xff", "cat \x80"}) {
        rejects([&] { build({"cat", bad}); });
        rejects([&] { finder.find(bad); });
        rejects([&] { build({}).find(bad); });
        rejects([&] { finder.parts(bad); });
        rejects([&] { finder.replace("cat", bad); });
        rejects([&] { finder.highlight(bad); });
    }
    const std::string emoji = "😀";
    for (std::size_t n = 1; n < emoji.size(); ++n) rejects([&] { finder.find(std::string_view(emoji.data(), n)); });
}

void large() {
    std::vector<std::string> terms;
    for (int i = 0; i < 100000; ++i) terms.push_back("name" + std::to_string(i) + "x");
    const auto finder = build(std::move(terms));
    const auto found = finder.find("name0x, name99999x and name100000x");
    CHECK(found.size() == 2 && found[0].index == 0 && found[1].index == 99999);
    Options options;
    options.edits = 1;
    const std::string word(100000, 'a');
    const auto long_term = build({word}, options);
    CHECK(long_term.find(word).at(0).edits == 0);
    CHECK(long_term.find(std::string_view(word).substr(1)).at(0).edits == 1);
    std::string text, marks = "a", removed;
    for (int i = 0; i < 250000; ++i) text += "cat ";
    for (int i = 0; i < 100000; ++i) {
        marks += "\u0301\u0323";
        removed += "\u00ad";
    }
    const auto cat = build({"cat"});
    CHECK(cat.find(text).size() == 250000);
    CHECK(cat.find(marks + " cat").at(0).start == marks.size() + 1);
    CHECK(cat.find(removed).empty());
    CHECK(cat.find("cat" + removed).at(0).end == 3);
}

void concurrent() {
    Options options;
    options.edits = 2;
    const auto finder = build({"Elizabeth", "猫", "バ", "Darcy"}, options);
    std::vector<std::future<void>> workers;
    for (int i = 0; i < 8; ++i) {
        workers.push_back(std::async(std::launch::async, [&] {
            for (int n = 0; n < 200; ++n) {
                const auto found = finder.find("Elizabth ﾊﾞ 猫 Darcey");
                CHECK(found.size() == 4 && found[0].edits == 1 && found[3].edits == 1);
                CHECK(found[1].term == "バ" && found[2].text() == "猫");
                CHECK(finder.replace("Elizabeth 猫", "-") == "- -");
            }
        }));
    }
    for (auto &worker : workers) worker.get();
}
} // namespace

int main(int argc, char **argv) {
    try {
        CHECK(argc == 3);
        cases(argv[1], argv[2]);
        output();
        settings();
        unicode();
        bad_utf8();
        large();
        concurrent();
        std::cout << "API, Unicode, invalid UTF-8, large inputs and eight threads passed\n";
    } catch (const std::exception &error) {
        std::cerr << error.what() << '\n';
        return 1;
    }
}

#include "search.hpp"

#include <algorithm>
#include <stdexcept>

namespace korasiku {

struct Finder::Index {
    std::vector<std::string> terms;
    detail::Search search;

    Index(std::vector<std::string> words, Options options)
        : terms(std::move(words)), search(terms, std::move(options)) {}
};

Finder::Finder(std::vector<std::string> terms, Options options)
    : index_(std::make_shared<Index>(std::move(terms), std::move(options))) {}

Finder build(std::vector<std::string> terms, Options options) {
    return Finder(std::move(terms), std::move(options));
}

std::vector<Match> find_once(std::string_view text, std::vector<std::string> terms, Options options) {
    return build(std::move(terms), std::move(options)).find(text);
}

Match::Match(std::string_view source, const std::string &word, std::size_t i, std::size_t from, std::size_t to,
             std::size_t distance)
    : term(word), index(i), start(from), end(to), edits(distance), prefix_(source.substr(0, from)),
      matched_(source.substr(from, to - from)) {}

Span Match::utf16() const noexcept {
    const auto from = detail::utf16_length(prefix_);
    return {from, from + detail::utf16_length(matched_)};
}

Span Match::characters() const noexcept {
    const auto count = [](std::string_view text) {
        std::size_t n = 0;
        for (unsigned char byte : text) n += (byte & 0xc0) != 0x80;
        return n;
    };
    const auto from = count(prefix_);
    return {from, from + count(matched_)};
}

std::vector<Match> Finder::find(std::string_view text) const {
    if (!index_ || index_->search.patterns.empty()) {
        detail::validate(text);
        return {};
    }
    const detail::Folded source(text, index_->search.options);
    const auto hits = index_->search.find(text, source);
    std::vector<Match> matches;
    matches.reserve(hits.size());
    for (const auto &h : hits)
        matches.push_back(
            Match(text, index_->terms[h.index], h.index, source.starts[h.from], source.ends[h.to - 1], h.edits));
    return matches;
}

std::vector<Part> Finder::parts(std::string_view text) const {
    auto matches = find(text);
    std::vector<Part> parts;
    std::size_t pos = 0;
    for (std::size_t i = 0; i < matches.size();) {
        const auto start = matches[i].start;
        if (pos < start) parts.push_back({text.substr(pos, start - pos), pos, start, {}});
        auto end = matches[i].end;
        std::vector<Match> inside;
        while (i < matches.size() && matches[i].start < end) {
            end = std::max(end, matches[i].end);
            inside.push_back(std::move(matches[i++]));
        }
        parts.push_back({text.substr(start, end - start), start, end, std::move(inside)});
        pos = end;
    }
    if (pos < text.size()) parts.push_back({text.substr(pos), pos, text.size(), {}});
    return parts;
}

std::string Finder::replace(std::string_view text, std::string_view by) const {
    detail::validate(by);
    return replace(text, [by](const Match &, std::string_view) { return std::string(by); });
}

std::string Finder::replace(std::string_view text,
                            const std::function<std::string(const Match &, std::string_view)> &by) const {
    if (!by) throw std::invalid_argument("korasiku: empty replacement callback");
    std::string out;
    out.reserve(text.size());
    std::size_t pos = 0;
    for (const auto &m : find(text)) {
        if (m.start < pos) continue;
        out.append(text.substr(pos, m.start - pos));
        const auto replacement = by(m, m.text());
        detail::validate(replacement);
        out.append(replacement);
        pos = m.end;
    }
    out.append(text.substr(pos));
    return out;
}

namespace {
void check_name(std::string_view name) {
    const auto valid = [](unsigned char c) {
        return detail::ascii_letter(c) || detail::between(c, '0', '9') || c == '-';
    };
    if (name.empty() || !detail::ascii_letter(static_cast<unsigned char>(name.front())) ||
        !std::all_of(name.begin(), name.end(), valid))
        throw std::invalid_argument("korasiku: invalid element or attribute name");
}

void escape(std::string &out, std::string_view text) {
    for (const auto c : text) {
        switch (c) {
        case '&':
            out.append("&amp;");
            break;
        case '<':
            out.append("&lt;");
            break;
        case '>':
            out.append("&gt;");
            break;
        case '"':
            out.append("&quot;");
            break;
        case '\'':
            out.append("&#39;");
            break;
        default:
            out.push_back(c);
        }
    }
}

void attributes(std::string &out, const HighlightOptions &style, const Match &first) {
    Attributes attrs;
    if (!style.class_name.empty()) attrs.emplace_back("class", style.class_name);
    if (style.attributes) {
        for (auto &extra : style.attributes(first)) {
            check_name(extra.first);
            const auto old =
                std::find_if(attrs.begin(), attrs.end(), [&](const auto &attr) { return attr.first == extra.first; });
            if (old == attrs.end())
                attrs.push_back(std::move(extra));
            else
                old->second = std::move(extra.second);
        }
    }
    for (const auto &[key, value] : attrs) {
        detail::validate(value);
        out += ' ';
        out += key;
        out += "=\"";
        escape(out, value);
        out += '"';
    }
}
} // namespace

std::string Finder::highlight(std::string_view text, const HighlightOptions &style) const {
    check_name(style.tag);
    detail::validate(style.class_name);
    std::string out;
    out.reserve(text.size());
    for (const auto &part : parts(text)) {
        if (part.matches.empty()) {
            escape(out, part.text);
            continue;
        }
        out += '<';
        out += style.tag;
        attributes(out, style, part.matches.front());
        out += '>';
        escape(out, part.text);
        out += "</";
        out += style.tag;
        out += '>';
    }
    return out;
}

} // namespace korasiku

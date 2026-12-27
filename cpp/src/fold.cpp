#include "fold.hpp"

#include <algorithm>

namespace korasiku::detail {
namespace {
bool space(char32_t c) {
    return between(c, 9, 13) || c == 32 || c == 0x85 || c == 0xa0 || between(c, 0x2000, 0x200a) || c == 0x2028 ||
           c == 0x2029 || c == 0x202f || c == 0x3000;
}

bool joins(char32_t c) {
    if (c < 0x300 || between(c, 0x2010, 0x206f) || between(c, 0x3000, 0x3029) || between(c, 0x3030, 0x3098) ||
        between(c, 0x309b, 0x30ff) || between(c, 0x4e00, 0x9fff))
        return false;
    return c == 0xff9e || c == 0xff9f || between(c, 0x1f3fb, 0x1f3ff) || mark(c);
}

bool regional(char32_t c) {
    return between(c, 0x1f1e6, 0x1f1ff);
}

bool accent(char32_t c) {
    return between(c, 0x300, 0x36f) || between(c, 0x1ab0, 0x1aff) || between(c, 0x1dc0, 0x1dff) ||
           between(c, 0x20d0, 0x20ff);
}

struct Buffers {
    std::u32string character, width, upper, lower, result;

    std::u32string_view fold(const Options &options) {
        std::u32string_view input = character;
        if (between(input.front(), 0xff00, 0xffef)) {
            normalize(input, true, width);
            input = width;
        }
        if (options.ignore_case) {
            fold_case(input, upper, lower);
            input = lower;
        }
        normalize(input, false, result);
        std::size_t count = 0;
        for (auto c : result) {
            if (c == 0xad || (options.ignore_accents && accent(c))) continue;
            if (c == 0x2018 || c == 0x2019 || c == 0x2bc) c = '\'';
            if (c == 0x2010 || c == 0x2011) c = '-';
            result[count++] = c;
        }
        result.resize(count);
        return result;
    }
};

// Each output carries the entire source character, including marks and joined emoji.
template <class Emit> void fold(std::string_view text, const Options &options, Emit emit) {
    Buffers buffers;
    std::size_t pos = 0, next = 0;
    char32_t current = 0;
    auto advance = [&] {
        pos = next;
        current = pos < text.size() ? read(text, next) : 0;
    };
    advance();
    while (pos < text.size()) {
        const auto start = pos;
        auto first = current;
        advance();
        if (space(first)) {
            while (space(current)) advance();
            emit(start, pos, U" ");
        } else if (first < 128 && current < 0x300) {
            if (options.ignore_case && between(first, 'A', 'Z')) first += 32;
            emit(start, pos, std::u32string_view(&first, 1));
        } else {
            auto &character = buffers.character;
            character.clear();
            character.push_back(first);
            if (regional(first) && regional(current)) {
                character.push_back(current);
                advance();
            }
            while (current == 0x200d || joins(current)) {
                const bool join_next = current == 0x200d;
                character.push_back(current);
                advance();
                if (join_next && pos < text.size()) {
                    character.push_back(current);
                    advance();
                }
            }
            emit(start, pos, buffers.fold(options));
        }
    }
}

bool edge(std::string_view text, std::size_t pos, int before) {
    while (pos < text.size()) {
        const auto c = read(text, pos);
        if (c == 0xad) continue;
        const int after = kind(c);
        return after == 0 || after != before;
    }
    return true;
}
} // namespace

bool starts_with_capital(std::string_view text) {
    std::size_t pos = 0;
    while (pos < text.size()) {
        const auto c = read(text, pos);
        // ECMAScript whitespace for the capital rule.
        if ((space(c) && c != 0x85) || c == 0x1680 || c == 0x205f || c == 0xfeff) continue;
        return capital(c);
    }
    return false;
}

std::u32string fold_term(std::string_view text, const Options &options) {
    std::u32string form;
    form.reserve(text.size());
    fold(text, options, [&](std::size_t, std::size_t, std::u32string_view part) { form.append(part); });
    const auto first = form.find_first_not_of(' ');
    if (first == std::u32string::npos) return {};
    form.resize(form.find_last_not_of(' ') + 1);
    form.erase(0, first);
    return form;
}

Folded::Folded(std::string_view text, const Options &options) {
    units.reserve(text.size());
    starts.reserve(text.size());
    ends.reserve(text.size());
    // ASCII has no joins, expansions or removed characters. The previous end
    // and the next start share an edge, even when a run of spaces collapses.
    if (std::all_of(text.begin(), text.end(), [](unsigned char c) { return c < 128; })) {
        bool previous_word = false;
        std::size_t pos = 0;
        while (pos < text.size()) {
            const auto start = pos;
            char32_t c = static_cast<unsigned char>(text[pos++]);
            if (space(c)) {
                c = ' ';
                while (pos < text.size() && space(static_cast<unsigned char>(text[pos]))) ++pos;
            } else if (options.ignore_case && between(c, 'A', 'Z')) {
                c += 32;
            }
            const bool word = ascii_letter(c) || between(c, '0', '9') || c == '_';
            const auto edge = options.whole_words && previous_word && word ? inside : start;
            starts.push_back(edge);
            ends.push_back(pos);
            units.push_back(c);
            previous_word = word;
        }
        return;
    }
    if (options.whole_words) end_edges.reserve(text.size());
    int before = 0;
    fold(text, options, [&](std::size_t start, std::size_t end, std::u32string_view part) {
        const bool can_begin = !part.empty() && (!options.whole_words || edge(text, start, before));
        if (options.whole_words) {
            for (auto pos = start; pos < end;) {
                const auto c = read(text, pos);
                if (c != 0xad && c != 0xff9e && c != 0xff9f && !mark(c)) before = kind(c);
            }
        }
        if (part.empty()) return;
        const auto from = units.size();
        units.append(part);
        starts.resize(units.size(), inside);
        ends.resize(units.size(), inside);
        if (can_begin) starts[from] = start;
        ends.back() = end;
        if (options.whole_words) {
            end_edges.resize(units.size(), false);
            end_edges.back() = edge(text, end, before);
        }
    });
}

} // namespace korasiku::detail

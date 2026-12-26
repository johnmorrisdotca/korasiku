#include "unicode.hpp"

#include <algorithm>
#include <iterator>
#include <stdexcept>

namespace korasiku::detail {

char32_t read(std::string_view text, std::size_t &pos) {
    const auto start = pos;
    const auto invalid = [start] {
        throw std::invalid_argument("korasiku: invalid UTF-8 at byte " + std::to_string(start));
    };
    const auto lead = static_cast<unsigned char>(text[pos++]);
    if (lead < 0x80) return lead;
    if (lead < 0xc2 || lead > 0xf4) invalid();
    const unsigned count = lead < 0xe0 ? 1 : lead < 0xf0 ? 2 : 3;
    if (count > text.size() - pos) invalid();
    char32_t value = lead & (0x3f >> count);
    for (unsigned i = 0; i < count; ++i) {
        const auto next = static_cast<unsigned char>(text[pos++]);
        if ((next & 0xc0) != 0x80) invalid();
        value = (value << 6) | (next & 0x3f);
    }
    if ((count == 2 && value < 0x800) || (count == 3 && value < 0x10000) || between(value, 0xd800, 0xdfff) ||
        value > 0x10ffff)
        invalid();
    return value;
}

void validate(std::string_view text) {
    std::size_t pos = 0;
    while (pos < text.size()) read(text, pos);
}

// These counts are used only on validated text. Each leading byte starts one code point.
std::size_t utf16_length(std::string_view text) noexcept {
    std::size_t count = 0;
    for (unsigned char byte : text) count += (byte < 0x80 || byte >= 0xc0) + (byte >= 0xf0);
    return count;
}

namespace {
struct Range {
    char32_t first, last;
    int value;
};
struct Class {
    char32_t code;
    int rank;
};
struct Mapping {
    char32_t code;
    std::u32string_view value;
};
struct Pair {
    char32_t first, second, combined;
};
#include "tables.inc"

enum Flags { Mark = 1, Letter = 2, Katakana = 4, Spaceless = 8, Upper = 16, Lower = 32, Cased = 64, Ignorable = 128 };

template <std::size_t N> int range_value(const Range (&table)[N], char32_t c) {
    const auto it = std::lower_bound(std::begin(table), std::end(table), c,
                                     [](const Range &r, char32_t key) { return r.last < key; });
    return it != std::end(table) && it->first <= c ? it->value : 0;
}

int properties(char32_t c) {
    if (c >= 128) return range_value(PROPERTIES, c);
    if (between(c, 'A', 'Z')) return Letter | Upper | Cased;
    if (between(c, 'a', 'z')) return Letter | Lower | Cased;
    if (between(c, '0', '9')) return Letter;
    return c == '\'' || c == '.' || c == ':' || c == '^' || c == 0x60 ? Ignorable : 0;
}

template <class T, std::size_t N> const T *lookup(const T (&table)[N], char32_t c) {
    const auto it =
        std::lower_bound(std::begin(table), std::end(table), c, [](const T &r, char32_t key) { return r.code < key; });
    return it != std::end(table) && it->code == c ? it : nullptr;
}

template <std::size_t N, std::size_t M>
void convert(char32_t c, const Range (&runs)[N], const Mapping (&multi)[M], std::u32string &out) {
    if (const auto delta = range_value(runs, c))
        out.push_back(static_cast<char32_t>(static_cast<int>(c) + delta));
    else if (const auto *entry = lookup(multi, c))
        out.append(entry->value);
    else
        out.push_back(c);
}

template <typename Iterator> bool adjacent_cased(Iterator first, Iterator last) {
    for (; first != last; ++first) {
        const auto flags = properties(*first);
        if (!(flags & Ignorable)) return flags & Cased;
    }
    return false;
}

int combining_class(char32_t c) {
    if (c < 0x300) return 0;
    const auto *entry = lookup(CLASSES, c);
    return entry ? entry->rank : 0;
}

// Hangul syllables have a regular decomposition into leading, vowel and trailing jamo.
constexpr char32_t syllable = 0xac00, leading = 0x1100, vowel = 0x1161, trailing = 0x11a7;
constexpr char32_t syllables = 19 * 21 * 28;

void decompose(char32_t c, bool compatibility, std::u32string &out) {
    if (c < 128) {
        out.push_back(c);
        return;
    }
    if (c >= syllable && c < syllable + syllables) {
        const auto offset = c - syllable;
        out.push_back(leading + offset / (21 * 28));
        out.push_back(vowel + offset / 28 % 21);
        if (offset % 28) out.push_back(trailing + offset % 28);
        return;
    }
    const auto *entry = compatibility ? lookup(COMPATIBILITY, c) : nullptr;
    if (!entry) entry = lookup(CANONICAL, c);
    if (entry)
        out.append(entry->value);
    else
        out.push_back(c);
}

char32_t compose(char32_t a, char32_t b) {
    if (between(a, leading, leading + 18) && between(b, vowel, vowel + 20))
        return syllable + ((a - leading) * 21 + b - vowel) * 28;
    if (a >= syllable && a < syllable + syllables && (a - syllable) % 28 == 0 &&
        between(b, trailing + 1, trailing + 27))
        return a + b - trailing;
    const auto key = std::make_pair(a, b);
    const auto it = std::lower_bound(std::begin(PAIRS), std::end(PAIRS), key, [](const Pair &p, const auto &k) {
        return std::make_pair(p.first, p.second) < k;
    });
    return it != std::end(PAIRS) && it->first == a && it->second == b ? it->combined : 0;
}

void recompose(std::u32string &out, std::size_t start) {
    std::size_t starter = start, write = start;
    int previous = 0;
    for (std::size_t i = start; i < out.size(); ++i) {
        const auto c = out[i];
        const auto rank = combining_class(c);
        // A mark of equal or higher class between the two characters blocks composition.
        if (write > start && (previous == 0 || previous < rank)) {
            if (const auto combined = compose(out[starter], c)) {
                out[starter] = combined;
                continue;
            }
        }
        if (!rank) starter = write;
        out[write++] = c;
        previous = rank;
    }
    out.resize(write);
}
} // namespace

bool mark(char32_t c) {
    return properties(c) & Mark;
}
bool letter(char32_t c) {
    return properties(c) & Letter;
}
bool capital(char32_t c) {
    return properties(c) & Upper;
}
bool small(char32_t c) {
    return properties(c) & Lower;
}
int kind(char32_t c) {
    if (c < 128) return ascii_letter(c) || between(c, '0', '9') || c == '_';
    const auto flags = properties(c);
    if (flags & Katakana) return 2;
    return (flags & (Letter | Spaceless)) == Letter;
}

void fold_case(std::u32string_view input, std::u32string &upper, std::u32string &out) {
    upper.clear();
    out.clear();
    for (const auto c : input) {
        if (c < 128)
            upper.push_back(between(c, 'a', 'z') ? c - 32 : c);
        else
            convert(c, UPPER, UPPER_MULTI, upper);
    }
    for (auto it = upper.begin(); it != upper.end(); ++it) {
        const auto c = *it;
        if (c < 128)
            out.push_back(between(c, 'A', 'Z') ? c + 32 : c);
        else if (c == 0x3a3 && adjacent_cased(std::make_reverse_iterator(it), upper.rend()) &&
                 !adjacent_cased(it + 1, upper.end()))
            out.push_back(0x3c2);
        else
            convert(c, LOWER, LOWER_MULTI, out);
    }
}

void normalize(std::u32string_view input, bool compatibility, std::u32string &out) {
    out.clear();
    // The JavaScript search normalizes a character longer than 64 UTF-16 units in chunks.
    const auto units = input.size() + std::count_if(input.begin(), input.end(), [](char32_t c) { return c > 0xffff; });
    const std::size_t size = units > 64 ? 32 : 64;
    while (!input.empty()) {
        const auto part = input.substr(0, size);
        input.remove_prefix(part.size());
        const auto start = out.size();
        int previous = 0;
        for (const auto c : part) {
            const auto first = out.size();
            decompose(c, compatibility, out);
            for (std::size_t i = first; i < out.size(); ++i) {
                const auto rank = combining_class(out[i]);
                if (rank == 0 || rank >= previous) {
                    previous = rank;
                    continue;
                }
                // Stable insertion within the current run of combining marks.
                auto dest = i;
                while (dest > start && combining_class(out[dest - 1]) > rank) --dest;
                std::rotate(out.begin() + dest, out.begin() + i, out.begin() + i + 1);
            }
        }
        if (compatibility) recompose(out, start);
    }
}

} // namespace korasiku::detail

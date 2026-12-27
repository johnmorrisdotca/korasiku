#include "search.hpp"

#include <stdexcept>
#include <unordered_set>

namespace korasiku::detail {
namespace {
void check_limit(double n) {
    if (!(n >= 0)) throw std::invalid_argument("korasiku: edits must be a nonnegative number");
}

std::size_t limit(std::string_view term, std::u32string_view form, const Edits &edits) {
    std::size_t length = 0, letters = 0;
    for (auto c : form) {
        if (mark(c) || between(c, 0x1160, 0x11ff)) continue;
        ++length;
        if (c != ' ') ++letters;
    }
    const auto cap = length ? (length - 1) / 2 : 0;
    double wanted;
    if (const auto *count = std::get_if<double>(&edits.value))
        wanted = *count;
    else if (const auto *callback = std::get_if<Edits::Callback>(&edits.value))
        wanted = (*callback)(term);
    else
        wanted = (letters >= 7) + (letters >= 10);
    check_limit(wanted);
    // Check the cap before converting, including for positive infinity.
    return wanted >= static_cast<double>(cap) ? cap : static_cast<std::size_t>(wanted);
}

using Word = std::pair<std::u32string, std::size_t>;
void add_plurals(const Pattern &p, std::vector<Word> &words) {
    const auto &form = p.form;
    auto last = std::find_if_not(form.rbegin(), form.rend(), mark);
    if (last == form.rend() || !between(*last, 'a', 'z')) return;
    words.emplace_back(form + U"s", p.index);
    words.emplace_back(form + U"es", p.index);
    if (form.size() >= 2 && form.back() == 'y') {
        const auto before = form[form.size() - 2];
        if (!mark(before) && std::u32string_view(U"aeiou").find(before) == std::u32string_view::npos)
            words.emplace_back(form.substr(0, form.size() - 1) + U"ies", p.index);
    }
}

// Wu and Manber (1992), Li et al. (2011). At least one of k+1 pieces survives.
// A swap across either cut can replace the first or last code point of a piece.
void cut(const Pattern &p, std::size_t id, std::vector<std::pair<std::u32string, Piece>> &pieces) {
    const auto &form = p.form;
    const auto count = p.limit + 1;
    const auto size = form.size() / count;
    const auto remainder = form.size() % count;
    // Round successive cuts to the nearest integer, halves up, without multiplying two lengths.
    std::size_t from = 0, carry = count / 2;
    for (std::size_t i = 0; i < count; ++i) {
        carry += remainder;
        const auto to = from + size + carry / count;
        carry %= count;
        const auto own = form.substr(from, to - from);
        const Piece owner{id, from, p.limit};
        pieces.emplace_back(own, owner);
        const bool left = from && form[from - 1] != own.front();
        const bool right = to < form.size() && form[to] != own.back();
        if (left) {
            auto changed = own;
            changed.front() = form[from - 1];
            pieces.emplace_back(changed, owner);
            if (right && own.size() > 1) {
                changed.back() = form[to];
                pieces.emplace_back(std::move(changed), owner);
            }
        }
        if (right) {
            auto changed = own;
            changed.back() = form[to];
            pieces.emplace_back(std::move(changed), owner);
        }
        from = to;
    }
}
} // namespace

Search::Search(const std::vector<std::string> &terms, Options settings) : options(std::move(settings)) {
    if (options.overlap != Overlap::all && options.overlap != Overlap::longest)
        throw std::invalid_argument("korasiku: overlap must be longest or all");
    if (const auto *count = std::get_if<double>(&options.edits.value)) check_limit(*count);
    if (const auto *callback = std::get_if<Edits::Callback>(&options.edits.value); callback && !*callback)
        throw std::invalid_argument("korasiku: empty edits callback");

    std::unordered_set<std::u32string_view> seen;
    patterns.reserve(terms.size());
    for (std::size_t i = 0; i < terms.size(); ++i) {
        auto form = fold_term(terms[i], options);
        if (form.empty() || seen.count(form)) continue;
        const auto k = limit(terms[i], form, options.edits);
        const bool capital = k && options.keep_capitals && starts_with_capital(terms[i]);
        const bool first = k && letter(form.front()), last = k && letter(form.back());
        patterns.push_back({std::move(form), i, k, capital, first, last});
        seen.insert(patterns.back().form);
    }
    options.edits = 0; // The callback is needed only while preparing terms.

    // Stable ordering in the trie gives written terms priority over plurals.
    std::vector<Word> words;
    std::vector<std::pair<std::u32string, Piece>> fragments;
    words.reserve(patterns.size());
    for (std::size_t i = 0; i < patterns.size(); ++i) {
        const auto &p = patterns[i];
        words.emplace_back(p.form, p.index);
        if (p.limit) {
            cut(p, i, fragments);
            span = std::max(span, p.form.size() + p.limit);
        }
    }
    if (options.plurals)
        for (const auto &p : patterns) add_plurals(p, words);
    exact.build(std::move(words));
    pieces.build(std::move(fragments));
}

} // namespace korasiku::detail

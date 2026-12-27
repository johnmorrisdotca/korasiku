#include "search.hpp"

#include <iterator>
#include <map>
#include <set>
#include <tuple>
#include <unordered_map>

namespace korasiku::detail {
namespace {
using Intervals = std::map<std::size_t, std::size_t>;

bool overlaps(const Intervals &taken, const Hit &h) {
    const auto next = taken.lower_bound(h.to);
    return next != taken.begin() && std::prev(next)->second > h.from;
}

bool take(Intervals &taken, const Hit &h) {
    if (overlaps(taken, h)) return false;
    taken.emplace(h.from, h.to);
    return true;
}

struct Near {
    Hit hit;
    int ends;
    std::size_t distance;
};

void closest(std::vector<Near> &near, std::vector<Hit> &hits) {
    std::sort(near.begin(), near.end(), [](const Near &a, const Near &b) {
        const auto &x = a.hit, &y = b.hit;
        return std::tie(x.index, x.edits, a.ends, a.distance, x.from, y.to) <
               std::tie(y.index, y.edits, b.ends, b.distance, y.from, x.to);
    });
    Intervals taken;
    std::size_t index = 0;
    for (const auto &n : near) {
        if (n.hit.index != index) {
            taken.clear();
            index = n.hit.index;
        }
        if (take(taken, n.hit)) hits.push_back(n.hit);
    }
}

// With one edit, a common prefix leaves only the first mismatch to account for.
// Both lengths have already been checked to be within one code point.
bool one_edit(std::u32string_view a, std::u32string_view b) {
    const auto common = std::min(a.size(), b.size());
    std::size_t i = 0;
    while (i < common && a[i] == b[i]) ++i;
    if (a.size() != b.size()) {
        const auto longer = a.size() > b.size() ? a : b;
        const auto shorter = a.size() > b.size() ? b : a;
        for (; i < common; ++i)
            if (longer[i + 1] != shorter[i]) return false;
        return true;
    }
    if (i == common) return false;
    // A second difference can only be the other half of an adjacent swap.
    if (i + 1 < common && a[i + 1] != b[i + 1]) {
        if (a[i] != b[i + 1] || a[i + 1] != b[i]) return false;
        ++i;
    }
    for (++i; i < common; ++i)
        if (a[i] != b[i]) return false;
    return true;
}

// Optimal string alignment. A swap uses the row two steps back. Cells farther
// than k from the diagonal already cost more than the allowed number of edits.
struct Rows {
    std::vector<std::size_t> two, one, row;

    template <class Found> void verify(std::u32string_view form, std::u32string_view part, std::size_t k, Found found) {
        const auto m = form.size(), width = part.size();
        const auto big = k + 1;
        two.resize(width + 1);
        one.resize(width + 1);
        row.resize(width + 1);
        for (std::size_t j = 0; j <= k; ++j) one[j] = j;
        for (std::size_t i = 1; i <= m; ++i) {
            const auto low = i > k ? i - k : 1;
            const auto high = std::min(width, i + k);
            row[low - 1] = i <= k ? i : big;
            auto best = row[low - 1];
            for (auto j = low; j <= high; ++j) {
                auto d = one[j - 1] + (form[i - 1] != part[j - 1]);
                if (j < i + k) d = std::min(d, one[j] + 1);
                d = std::min(d, row[j - 1] + 1);
                if (i > 1 && j > 1 && form[i - 2] == part[j - 1] && form[i - 1] == part[j - 2])
                    d = std::min(d, two[j - 2] + 1);
                row[j] = d;
                best = std::min(best, d);
            }
            if (best > k) return;
            two.swap(one);
            one.swap(row);
        }
        for (auto j = m - k; j <= width; ++j)
            if (one[j] && one[j] <= k) found(j, one[j]);
    }
};

void near_search(const Search &search, std::string_view text, const Folded &source, std::vector<Hit> &hits) {
    const std::u32string_view units = source.units;
    std::vector<Near> near;
    Rows rows;
    std::set<std::pair<std::size_t, std::size_t>> checked;
    auto turn = search.span;
    search.pieces.scan(units, [&](std::size_t at, std::size_t, const Piece *first, const Piece *last) {
        if (at >= turn) {
            // No future piece can reach back farther than the longest form plus its edits.
            checked.erase(checked.begin(), checked.lower_bound({at - search.span, 0}));
            turn = at + search.span;
        }
        for (auto piece = first; piece != last; ++piece) {
            const auto k = piece->limit;
            if (at + k < piece->offset) continue;
            const auto low = at > piece->offset + k ? at - piece->offset - k : 0;
            const auto high = std::min(at + k - piece->offset, units.size() - 1);
            for (auto from = low; from <= high; ++from) {
                if (!source.can_start(from) || units[from] == ' ') continue;
                const auto &p = search.patterns[piece->pattern];
                const auto m = p.form.size();
                if (units.size() - from < m - k) break;
                if (p.first_letter && !letter(units[from])) continue;
                if (p.capital) {
                    auto pos = source.starts[from];
                    if (small(read(text, pos))) continue;
                }
                const auto part = units.substr(from, m + k);
                const auto valid_end = [&](std::size_t length) {
                    const auto end = part[length - 1];
                    return source.can_end(from + length) && end != ' ' && (!p.last_letter || letter(end));
                };
                const auto record = [&](std::size_t length, std::size_t edits) {
                    const int ends = (part.front() != p.form.front()) + (part[length - 1] != p.form.back());
                    const auto distance = ends ? length : std::max(length, m) - std::min(length, m);
                    near.push_back({{p.index, from, from + length, edits}, ends, distance});
                };
                if (k == 1) {
                    for (auto n = m - 1; n <= part.size(); ++n)
                        if (valid_end(n) && one_edit(p.form, part.substr(0, n))) record(n, 1);
                } else {
                    auto n = m - k;
                    while (n <= part.size() && !valid_end(n)) ++n;
                    if (n > part.size() || !checked.emplace(from, piece->pattern).second) continue;
                    rows.verify(p.form, part, k, [&](std::size_t length, std::size_t edits) {
                        if (valid_end(length)) record(length, edits);
                    });
                }
            }
        }
    });
    closest(near, hits);
}

bool earlier(const Hit &a, const Hit &b) {
    if (a.from != b.from) return a.from < b.from;
    if (a.to != b.to) return a.to > b.to;
    return a.index < b.index;
}

std::size_t length(std::string_view text, const Folded &source, const Hit &h) {
    const auto start = source.starts[h.from];
    return utf16_length(text.substr(start, source.ends[h.to - 1] - start));
}

// Prefix maxima locate every exact match touching h, including a long one
// that starts before the nearest neighbour. The promotion rule uses UTF-16.
bool promote(std::string_view text, const Folded &source, const std::vector<Hit> &exact,
             const std::vector<std::size_t> &ends, const Hit &h) {
    auto i = static_cast<std::size_t>(std::upper_bound(ends.begin(), ends.end(), h.from) - ends.begin());
    std::size_t longest = 0;
    for (; i < exact.size() && exact[i].from < h.to; ++i) {
        const auto &e = exact[i];
        if (e.to <= h.from) continue;
        if (e.from < h.from || e.to > h.to) return false;
        longest = std::max(longest, length(text, source, e));
    }
    return longest && length(text, source, h) - longest >= 4 * h.edits;
}

void choose_all(std::vector<Hit> &hits) {
    // Near hits for each term are already disjoint. Keep only the furthest
    // exact end at each start so an inner match cannot hide its plural.
    std::unordered_map<std::size_t, Intervals> exact;
    for (const auto &h : hits) {
        if (h.edits) continue;
        auto &taken = exact[h.index];
        if (taken.empty() || taken.rbegin()->second < h.to) taken.emplace(h.from, h.to);
    }
    hits.erase(std::remove_if(hits.begin(), hits.end(),
                              [&](const Hit &h) {
                                  if (!h.edits) return false;
                                  const auto it = exact.find(h.index);
                                  return it != exact.end() && overlaps(it->second, h);
                              }),
               hits.end());
}

void choose_longest(std::string_view text, const Folded &source, std::vector<Hit> &hits) {
    std::vector<Hit> exact;
    std::vector<std::size_t> ends;
    for (const auto &h : hits) {
        if (h.edits) continue;
        exact.push_back(h);
        ends.push_back(ends.empty() ? h.to : std::max(ends.back(), h.to));
    }
    std::vector<Hit> early, late;
    for (const auto &h : hits) {
        if (!h.edits || promote(text, source, exact, ends, h))
            early.push_back(h);
        else
            late.push_back(h);
    }
    const auto priority = [](const Hit &a, const Hit &b) {
        if (a.from == b.from && a.to == b.to && a.edits != b.edits) return a.edits < b.edits;
        return earlier(a, b);
    };
    std::sort(early.begin(), early.end(), priority);
    std::sort(late.begin(), late.end(), priority);
    Intervals taken;
    hits.clear();
    for (const auto &h : early)
        if (take(taken, h)) hits.push_back(h);
    for (const auto &h : late)
        if (take(taken, h)) hits.push_back(h);
    std::sort(hits.begin(), hits.end(), earlier);
}
} // namespace

std::vector<Hit> Search::find(std::string_view text, const Folded &source) const {
    std::vector<Hit> hits;
    exact.scan(source.units, [&](std::size_t from, std::size_t to, const std::size_t *owner, const std::size_t *) {
        if (source.can_start(from) && source.can_end(to)) hits.push_back({*owner, from, to, 0});
    });
    const auto count = hits.size();
    near_search(*this, text, source, hits);
    std::sort(hits.begin(), hits.end(), earlier);
    if (hits.size() == count) {
        if (options.overlap == Overlap::longest) {
            std::size_t end = 0;
            hits.erase(std::remove_if(hits.begin(), hits.end(),
                                      [&](const Hit &h) {
                                          if (h.from < end) return true;
                                          end = h.to;
                                          return false;
                                      }),
                       hits.end());
        }
    } else if (options.overlap == Overlap::all)
        choose_all(hits);
    else
        choose_longest(text, source, hits);
    return hits;
}

} // namespace korasiku::detail

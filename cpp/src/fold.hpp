#pragma once

#include "unicode.hpp"

namespace korasiku::detail {

std::u32string fold_term(std::string_view text, const Options &options);
bool starts_with_capital(std::string_view text);

struct Folded {
    std::u32string units;
    // A removed character can leave two distinct offsets at the same folded position.
    std::vector<std::size_t> starts;
    std::vector<std::size_t> ends;
    std::vector<bool> end_edges;
    static constexpr auto inside = std::string_view::npos;

    Folded(std::string_view text, const Options &options);
    bool can_start(std::size_t from) const { return starts[from] != inside; }
    // With no separate end edges, the end coincides with the next start.
    bool can_end(std::size_t to) const {
        return end_edges.empty() ? to == units.size() || can_start(to) : end_edges[to - 1];
    }
};

} // namespace korasiku::detail

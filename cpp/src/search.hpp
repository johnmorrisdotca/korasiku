#pragma once

#include "fold.hpp"
#include "trie.hpp"

namespace korasiku::detail {

struct Hit {
    std::size_t index, from, to, edits;
};

struct Pattern {
    std::u32string form;
    std::size_t index, limit;
    bool capital, first_letter, last_letter;
};

struct Piece {
    // Keep the search window next to the owner so a missed word edge
    // can rule out the piece before accessing the full pattern.
    std::size_t pattern, offset, limit;
};

struct Search {
    Options options;
    std::vector<Pattern> patterns;
    Trie<std::size_t> exact;
    Trie<Piece> pieces;
    std::size_t span = 4096;

    Search(const std::vector<std::string> &terms, Options settings);
    std::vector<Hit> find(std::string_view text, const Folded &source) const;
};

} // namespace korasiku::detail

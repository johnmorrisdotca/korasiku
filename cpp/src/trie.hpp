#pragma once

#include <algorithm>
#include <string_view>
#include <utility>
#include <vector>

namespace korasiku::detail {

// Aho and Corasick (1975). Siblings occupy a contiguous range in code point order.
template <class Owner> class Trie {
    struct Node {
        char32_t label = 0;
        std::size_t depth = 0;
        std::size_t first = 0, last = 0;
        std::size_t failure = 0, hit = 0, suffix = 0;
        std::size_t begin = 0, end = 0;
    };

    std::vector<Node> nodes;
    std::vector<Owner> owners;
    std::vector<std::size_t> ascii;
    static constexpr std::size_t width = 128, rows = 4096;

    std::size_t step(std::size_t at, char32_t c) const {
        for (;;) {
            if (at < rows && c < width) return ascii[at * width + c];
            const auto first = nodes.begin() + nodes[at].first;
            const auto last = nodes.begin() + nodes[at].last;
            const auto child =
                std::lower_bound(first, last, c, [](const Node &n, char32_t key) { return n.label < key; });
            if (child != last && child->label == c) return static_cast<std::size_t>(child - nodes.begin());
            if (at == 0) return 0;
            at = nodes[at].failure;
        }
    }

    void link() {
        // Cache complete transitions near the root, including the failure transitions.
        ascii.resize(std::min(rows, nodes.size()) * width);
        for (std::size_t at = 0; at < nodes.size(); ++at) {
            auto &node = nodes[at];
            const auto back = node.failure;
            node.suffix = nodes[back].hit;
            node.hit = node.begin == node.end ? node.suffix : at;
            if (at && at < rows) std::copy_n(ascii.begin() + back * width, width, ascii.begin() + at * width);
            for (auto i = node.first; i < node.last; ++i) {
                const auto c = nodes[i].label;
                if (at) nodes[i].failure = step(back, c);
                if (at < rows && c < width) ascii[at * width + c] = i;
            }
        }
    }

  public:
    // A sorted group shares a prefix. Split it into child groups, one level at a time.
    template <class Word> void build(std::vector<std::pair<Word, Owner>> entries) {
        if (entries.empty()) return;
        std::stable_sort(entries.begin(), entries.end(),
                         [](const auto &a, const auto &b) { return a.first < b.first; });
        owners.reserve(entries.size());
        for (const auto &entry : entries) owners.push_back(entry.second);
        nodes.push_back({});
        nodes.front().end = entries.size();
        for (std::size_t at = 0; at < nodes.size(); ++at) {
            const auto depth = nodes[at].depth;
            auto pos = nodes[at].begin;
            const auto stop = nodes[at].end;
            while (pos < stop && entries[pos].first.size() == depth) ++pos;
            nodes[at].end = pos;
            nodes[at].first = nodes.size();
            while (pos < stop) {
                Node child;
                child.label = entries[pos].first[depth];
                child.depth = depth + 1;
                child.begin = pos++;
                while (pos < stop && entries[pos].first[depth] == child.label) ++pos;
                child.end = pos;
                nodes.push_back(child);
            }
            nodes[at].last = nodes.size();
        }
        link();
    }

    template <class Found> void scan(std::u32string_view text, Found found) const {
        if (nodes.empty()) return;
        std::size_t at = 0;
        for (std::size_t i = 0; i < text.size(); ++i) {
            at = step(at, text[i]);
            for (auto hit = nodes[at].hit; hit; hit = nodes[hit].suffix) {
                const auto &node = nodes[hit];
                found(i + 1 - node.depth, i + 1, owners.data() + node.begin, owners.data() + node.end);
            }
        }
    }
};

} // namespace korasiku::detail

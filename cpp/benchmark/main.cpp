// Same input, loop and timing as rust/benchmark. Use "profile" or "profile-exact"
// to repeat just the search with 100,000 terms for eight seconds.
#include <korasiku.hpp>

#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <tuple>
#include <unordered_set>

namespace {
using Clock = std::chrono::steady_clock;
using Hit = std::tuple<std::size_t, std::size_t, std::size_t, std::size_t>;
using Hits = std::vector<Hit>;
constexpr std::size_t words = 256, size = 8;

std::string word(std::uint64_t &seed) {
    std::string result;
    for (std::size_t i = 0; i < size; ++i) {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        result += static_cast<char>('a' + seed % 10);
    }
    return result;
}

std::pair<std::vector<std::string>, std::string> input(std::size_t count) {
    std::uint64_t seed = 37;
    std::unordered_set<std::string> seen;
    std::vector<std::string> terms;
    terms.reserve(count);
    while (terms.size() < count) {
        auto term = word(seed);
        if (seen.insert(term).second) terms.push_back(std::move(term));
    }
    std::string text;
    for (std::size_t i = 0; i < words; ++i) {
        auto w = i % 8 < 2 ? terms[i * 7919 % count] : word(seed);
        if (i % 8 == 1) std::swap(w[3], w[4]);
        if (i) text += ' ';
        text += w;
    }
    return {std::move(terms), std::move(text)};
}

// A stretch within one edit of an eight-letter word must be a single word
// here. The loop compares every term with every word using the entire table.
std::size_t distance(std::string_view a, std::string_view b) {
    std::size_t d[size + 1][size + 1];
    for (std::size_t i = 0; i <= size; ++i) d[0][i] = d[i][0] = i;
    for (std::size_t i = 1; i <= size; ++i) {
        for (std::size_t j = 1; j <= size; ++j) {
            const auto change = d[i - 1][j - 1] + (a[i - 1] != b[j - 1]);
            auto best = std::min({change, d[i - 1][j] + 1, d[i][j - 1] + 1});
            if (i > 1 && j > 1 && a[i - 2] == b[j - 1] && a[i - 1] == b[j - 2])
                best = std::min(best, d[i - 2][j - 2] + 1);
            d[i][j] = best;
        }
    }
    return d[size][size];
}

Hits loop(const std::vector<std::string> &terms, const std::array<std::string_view, words> &parts, std::size_t edits) {
    using Score = std::pair<std::size_t, std::size_t>;
    std::array<Score, words> best;
    best.fill({edits + 1, 0});
    for (std::size_t index = 0; index < terms.size(); ++index) {
        for (std::size_t i = 0; i < words; ++i) {
            const auto d = edits ? distance(terms[index], parts[i]) : std::size_t(terms[index] != parts[i]);
            if (d <= edits) best[i] = std::min(best[i], Score{d, index});
        }
    }
    Hits hits;
    for (std::size_t i = 0; i < words; ++i) {
        const auto [d, index] = best[i];
        const auto start = i * (size + 1);
        if (d <= edits) hits.emplace_back(index, start, start + size, d);
    }
    return hits;
}

template <class Run> double median(Run run, const Hits &expected) {
    std::vector<double> samples;
    Clock::duration elapsed{};
    while (samples.size() < 3 || elapsed < std::chrono::milliseconds(300)) {
        const auto start = Clock::now();
        const auto found = run();
        const auto took = Clock::now() - start;
        if (found != expected) throw std::runtime_error("search and loop disagree");
        elapsed += took;
        samples.push_back(std::chrono::duration<double, std::micro>(took).count());
    }
    std::sort(samples.begin(), samples.end());
    return samples[samples.size() / 2];
}
} // namespace

int main(int argc, char **argv) {
    const std::string_view mode = argc > 1 ? argv[1] : "";
    const bool profile = mode == "profile" || mode == "profile-exact";
    std::cout << "terms edits matches build_ms finder_us loop_us\n" << std::fixed << std::setprecision(2);
    for (std::size_t count : {10, 1000, 100000}) {
        if (profile && count != 100000) continue;
        const auto data = input(count);
        const auto &terms = data.first;
        const auto &text = data.second;
        std::array<std::string_view, words> parts;
        for (std::size_t i = 0; i < words; ++i) parts[i] = std::string_view(text).substr(i * (size + 1), size);
        for (std::size_t edits : {0, 1}) {
            if (profile && edits != (mode == "profile" ? 1u : 0u)) continue;
            korasiku::Options options;
            options.edits = static_cast<double>(edits);
            const auto start = Clock::now();
            const auto finder = korasiku::build(terms, options);
            const auto build = std::chrono::duration<double, std::milli>(Clock::now() - start).count();
            const auto search = [&] {
                Hits hits;
                for (const auto &m : finder.find(text)) hits.emplace_back(m.index, m.start, m.end, m.edits);
                return hits;
            };
            if (profile) {
                const auto until = Clock::now() + std::chrono::seconds(8);
                std::size_t matches = 0;
                while (Clock::now() < until) matches += search().size();
                std::cout << matches << " matches\n";
                return 0;
            }
            const auto expected = loop(terms, parts, edits);
            const auto fast = median(search, expected);
            const auto slow = median([&] { return loop(terms, parts, edits); }, expected);
            std::cout << count << ' ' << edits << ' ' << expected.size() << ' ' << build << ' ' << fast << ' ' << slow
                      << '\n';
        }
    }
}

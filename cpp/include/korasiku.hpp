#ifndef KORASIKU_HPP
#define KORASIKU_HPP

#include <cstddef>
#include <functional>
#include <memory>
#include <string>
#include <string_view>
#include <utility>
#include <variant>
#include <vector>

namespace korasiku {

enum class Overlap { longest, all };

struct Edits {
    using Callback = std::function<double(std::string_view)>;
    struct Auto {};

    Edits(double count = 0) : value(count) {}
    static Edits automatic() { return Auto{}; }
    static Edits by_term(Callback callback) { return Edits(std::move(callback)); }

    std::variant<double, Auto, Callback> value;

  private:
    Edits(Auto mode) : value(mode) {}
    Edits(Callback callback) : value(std::move(callback)) {}
};

struct Options {
    bool whole_words = true;
    bool ignore_case = true;
    bool ignore_accents = false;
    bool plurals = false;
    Overlap overlap = Overlap::longest;
    Edits edits;
    bool keep_capitals = true;
};

using Span = std::pair<std::size_t, std::size_t>;

class Match {
  public:
    std::string term; // The first spelling of this term, owned by the match.
    std::size_t index;
    std::size_t start;
    std::size_t end;
    std::size_t edits;

    // The original text must stay alive and unchanged while these views are in use.
    std::string_view text() const noexcept { return matched_; }
    Span utf16() const noexcept;
    Span characters() const noexcept;

  private:
    friend class Finder;
    Match(std::string_view source, const std::string &term, std::size_t index, std::size_t start, std::size_t end,
          std::size_t edits);
    std::string_view prefix_;
    std::string_view matched_;
};

struct Part {
    std::string_view text;
    std::size_t start;
    std::size_t end;
    std::vector<Match> matches;
};

using Attributes = std::vector<std::pair<std::string, std::string>>;
struct HighlightOptions {
    std::string tag = "mark";
    std::string class_name;
    std::function<Attributes(const Match &)> attributes;
};

class Finder {
  public:
    // Owns the terms. All searches on a prepared finder can run concurrently.
    explicit Finder(std::vector<std::string> terms, Options options = {});

    // UTF-8 in, byte offsets out. Invalid UTF-8 or settings throw std::invalid_argument.
    std::vector<Match> find(std::string_view text) const;
    std::vector<Part> parts(std::string_view text) const;
    std::string replace(std::string_view text, std::string_view by) const;
    std::string replace(std::string_view text,
                        const std::function<std::string(const Match &, std::string_view)> &by) const;
    std::string highlight(std::string_view text, const HighlightOptions &style = {}) const;

  private:
    struct Index;
    std::shared_ptr<const Index> index_;
};

Finder build(std::vector<std::string> terms, Options options = {});
std::vector<Match> find_once(std::string_view text, std::vector<std::string> terms, Options options = {});

} // namespace korasiku
#endif

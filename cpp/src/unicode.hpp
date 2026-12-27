#pragma once

#include <korasiku.hpp>

namespace korasiku::detail {

char32_t read(std::string_view text, std::size_t &pos);
void validate(std::string_view text);
std::size_t utf16_length(std::string_view text) noexcept;

inline bool between(char32_t c, char32_t first, char32_t last) {
    return first <= c && c <= last;
}
inline bool ascii_letter(char32_t c) {
    return between(c, 'a', 'z') || between(c, 'A', 'Z');
}

bool mark(char32_t c);
bool letter(char32_t c);
bool capital(char32_t c);
bool small(char32_t c);
int kind(char32_t c);
void fold_case(std::u32string_view input, std::u32string &upper, std::u32string &out);
void normalize(std::u32string_view input, bool compatibility, std::u32string &out);

} // namespace korasiku::detail

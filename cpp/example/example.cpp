#include <iostream>
#include <korasiku.hpp>

int main() {
    korasiku::Options options;
    options.edits = korasiku::Edits::automatic();
    const auto finder = korasiku::build({"Elizabeth", "猫"}, options);
    const std::string text = "Elisabeth saw a 🐈猫.";
    for (const auto &m : finder.find(text)) {
        std::cout << m.text() << " -> " << m.term << " (" << m.edits << ")\n";
    }
    const auto cat = korasiku::find_once(text, {"猫"}).at(0);
    std::cout << cat.start << ' ' << cat.utf16().first << ' ' << cat.characters().first << '\n';
    std::cout << finder.highlight(text) << '\n';
}

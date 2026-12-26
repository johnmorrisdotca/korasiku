"""Run with python python/benchmark/measure.py after installing korasiku."""

import platform
import re
from statistics import median
from timeit import repeat

from korasiku import build


def measure(size: int, runs: int) -> None:
    terms = [f"item{i:06d}" for i in range(size)]
    text = " ".join(terms[i % size] if i % 40 == 0 else f"word{i:06d}" for i in range(400))
    finder = build(terms, ignore_case=False)
    patterns = [re.compile(rf"\b{re.escape(term)}\b") for term in terms]

    def search():
        return [(m.start, m.end, m.index, m.term, m.edits) for m in finder.find(text)]

    def loop():
        return sorted(
            (m.start(), m.end(), index, m.group(), 0)
            for index, pattern in enumerate(patterns)
            for m in pattern.finditer(text)
        )

    expected = loop()
    assert len(expected) == 10 and search() == expected
    times = [median(repeat(fn, number=runs, repeat=5)) * 1000 / runs for fn in (search, loop)]
    print(f"{size:>7,} terms  {len(text):,} characters  {times[0]:9.4f} ms Korasiku  {times[1]:9.4f} ms re")


if __name__ == "__main__":
    print(platform.platform(), platform.python_implementation(), platform.python_version())
    for count, number in ((10, 200), (1_000, 10), (100_000, 1)):
        measure(count, number)

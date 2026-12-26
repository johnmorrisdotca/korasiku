"""Run with python -m unittest discover -s python/tests after installing the package."""

import json
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Barrier

import korasiku
from korasiku import build, find_once


class SharedCases(unittest.TestCase):
    def test_every_case(self):
        # The source distribution includes the shared file alongside this test.
        path = Path(__file__).resolve().parents[2] / "test" / "cases.json"
        if not path.is_file():
            path = Path(__file__).with_name("cases.json")
        cases = json.loads(path.read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(cases), 1259)
        names = {
            "wholeWords": "whole_words",
            "ignoreCase": "ignore_case",
            "ignoreAccents": "ignore_accents",
            "keepCapitals": "keep_capitals",
        }
        for case in cases:
            with self.subTest(name=case["name"]):
                text, terms = case["text"], case["terms"]
                options = {names.get(key, key): value for key, value in case["options"].items()}
                found = find_once(text, terms, **options)
                self.assertEqual(
                    [(m.term, m.index, m.edits, [m.start, m.end], text[m.start : m.end]) for m in found],
                    [(terms[m["index"]], m["index"], m["edits"], m["characters"], m["text"]) for m in case["matches"]],
                )


class Search(unittest.TestCase):
    def test_original_characters(self):
        text = "👨‍👩‍👧 🇨🇦 ｶﾞ cafe\u0301 Straße"
        matches = find_once(text, ["👨", "🇨🇦", "ガ", "café", "strasse"])
        self.assertEqual(
            [(m.start, m.end, text[m.start : m.end]) for m in matches],
            [(6, 8, "🇨🇦"), (9, 11, "ｶﾞ"), (12, 17, "cafe\u0301"), (18, 24, "Straße")],
        )
        self.assertEqual(find_once("😀猫", ["猫"])[0].start, 1)

    def test_ownership_and_empty_forms(self):
        terms = ["", "  ", "Cat", "cat"]
        finder = build(terms)
        terms.clear()
        match = finder.find("a CAT")[0]
        self.assertIsInstance(match, korasiku.Match)
        self.assertEqual((match.term, match.index, match.edits), ("Cat", 2, 0))
        self.assertEqual(finder.find("CAT"), finder.find("cat"))
        self.assertEqual(finder.find(""), [])
        self.assertEqual(build([]).find("cat"), [])
        self.assertEqual(build(iter(["cat"])).find("cat")[0].term, "cat")

    def test_limits(self):
        calls = []

        def limit(term):
            calls.append(term)
            return 1 if term == "Darcy" else 0

        finder = build(["Darcy", "", "darcy", "Bingley"], edits=limit, plurals=True)
        self.assertEqual([m.term for m in finder.find("Darcey and Bingly")], ["Darcy"])
        self.assertEqual(finder.find("Darcey")[0].edits, 1)
        self.assertEqual(calls, ["Darcy", "Bingley"])
        self.assertEqual(find_once("cta", ["cat"], edits=0.9), [])
        self.assertEqual(find_once("cta", ["cat"], edits=1.9)[0].edits, 1)
        self.assertEqual(find_once("cta", ["cat"], edits=10**500)[0].edits, 1)
        self.assertEqual(find_once("Elisabeth", ["Elizabeth"], edits="auto")[0].edits, 1)

    def test_threaded_searches(self):
        finder = build(["Elizabeth", "東京", "ガ"], edits="auto")
        ready = Barrier(4)

        def search(n):
            text = "😀" * n + "Elisabeth 東京ｶﾞ"
            ready.wait(timeout=10)
            for _ in range(50):
                found = finder.find(text)
                self.assertEqual([(m.start, m.end) for m in found], [(n, n + 9), (n + 10, n + 12), (n + 12, n + 14)])
                self.assertEqual(finder.replace(text, lambda m, _: m.term), "😀" * n + "Elizabeth 東京ガ")

        with ThreadPoolExecutor(max_workers=4) as workers:
            list(workers.map(search, range(4)))

    def test_large_input(self):
        finder = build([f"term{i}" for i in range(100_000)])
        text = "😀 " + "term99999 " * 100_000
        found = finder.find(text)
        self.assertEqual(len(found), 100_000)
        self.assertEqual((found[0].index, found[0].start, found[-1].end), (99_999, 2, len(text) - 1))


class Output(unittest.TestCase):
    def setUp(self):
        self.finder = build(["New York", "York City", "City Hall"], overlap="all")
        self.text = "😀 new\nYork City Hall!"

    def test_parts(self):
        parts = self.finder.parts(self.text)
        self.assertEqual([p.text for p in parts], ["😀 ", "new\nYork City Hall", "!"])
        self.assertEqual([p.matches for p in parts], [[], self.finder.find(self.text), []])
        for part in parts:
            self.assertIsInstance(part, korasiku.Part)
            self.assertEqual(self.text[part.start : part.end], part.text)
        self.assertEqual(self.finder.parts(""), [])
        self.assertEqual([p.text for p in build(["a", "b"], whole_words=False).parts("ab")], ["a", "b"])

    def test_replace(self):
        self.assertEqual(self.finder.replace(self.text, "X"), "😀 X X!")
        calls = []

        def replace(match, original):
            calls.append((match.term, original))
            return match.term

        self.assertEqual(self.finder.replace(self.text, replace), "😀 New York City Hall!")
        self.assertEqual(calls, [("New York", "new\nYork"), ("City Hall", "City Hall")])

    def test_highlight(self):
        self.assertEqual(self.finder.highlight(self.text), "😀 <mark>new\nYork City Hall</mark>!")
        self.assertEqual(
            self.finder.highlight(
                '<"New York City"> & \'',
                tag="span",
                class_name="old",
                attributes=lambda m: {"class": 'x&"', "data-index": str(m.index)},
            ),
            '&lt;&quot;<span class="x&amp;&quot;" data-index="0">New York City</span>&quot;&gt; &amp; &#39;',
        )


class Errors(unittest.TestCase):
    def test_lone_surrogates(self):
        for bad in ("\ud800", "x\udfff"):
            with self.assertRaises(UnicodeEncodeError):
                build([bad])
            with self.assertRaises(UnicodeEncodeError):
                build(["cat"]).find(bad)

    def test_wrong_types(self):
        finder = build(["cat"])
        for call in (
            lambda: build(None),
            lambda: build("cat"),
            lambda: build(["cat", 3]),
            lambda: build([], ignore_case=1),
            lambda: build([], overlap=None),
            lambda: build([], edits=True),
            lambda: build([], edits="1"),
            lambda: build(["cat"], edits=lambda _: None),
            lambda: finder.find(b"cat"),
            lambda: finder.replace("cat", 42),
            lambda: finder.replace("cat", lambda *_: None),
            lambda: finder.highlight("cat", class_name=False),
            lambda: finder.highlight("cat", attributes=lambda _: {"title": 1}),
        ):
            with self.assertRaisesRegex(TypeError, "^korasiku: "):
                call()

    def test_wrong_values(self):
        finder = build(["cat"])
        for value in (-1, float("nan")):
            with self.assertRaisesRegex(ValueError, "^korasiku: "):
                build([], edits=value)
            with self.assertRaisesRegex(ValueError, "^korasiku: "):
                build(["cat"], edits=lambda _, value=value: value)
        with self.assertRaisesRegex(ValueError, "^korasiku: "):
            build([], overlap="none")
        for name in ("", "1a", "a b", "<b>", "a\n", "猫", "a_b"):
            with self.assertRaisesRegex(ValueError, "^korasiku: "):
                finder.highlight("", tag=name)
            with self.assertRaisesRegex(ValueError, "^korasiku: "):
                finder.highlight("cat", attributes=lambda _, name=name: {name: "x"})

    def test_original_exceptions(self):
        error = RuntimeError("from the caller")
        calls = []

        def fail(*args):
            calls.append(args)
            raise error

        finder = build(["cat"])
        for call in (
            lambda: build(["cat", "dog"], edits=fail),
            lambda: finder.replace("cat", fail),
            lambda: finder.highlight("cat", attributes=fail),
        ):
            with self.assertRaises(RuntimeError) as caught:
                call()
            self.assertIs(caught.exception, error)
        self.assertEqual(len(calls), 3)
        self.assertEqual(calls[0], ("cat",))

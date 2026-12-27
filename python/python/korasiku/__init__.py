"""Korasiku コラシック searches a text for many terms, with optional typing mistakes.

>>> from korasiku import build
>>> finder = build(["Elizabeth", "Darcy"], edits="auto")
>>> finder.replace("Elisabeth bowed to Darcy.", lambda match, original: match.term)
'Elizabeth bowed to Darcy.'

Match offsets count Python characters. Use text[match.start:match.end] for the original spelling.
"""

from __future__ import annotations

import html
import re
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass
from typing import Literal

from ._korasiku import Match, NativeFinder, __version__

__all__ = ["Finder", "Match", "Part", "__version__", "build", "find_once"]

_Edits = float | Literal["auto"] | Callable[[str], float]
_Replacement = str | Callable[[Match, str], str]
_Attributes = Callable[[Match], Mapping[str, str]]


@dataclass(frozen=True, slots=True)
class Part:
    """A stretch of the original text, with all its overlapping matches."""

    text: str
    start: int
    end: int
    matches: list[Match]


def _string(value: str, name: str) -> str:
    if not isinstance(value, str):
        raise TypeError(f"korasiku: {name} must be a string")
    return value


def _limit(value: float) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError("korasiku: edits must be a number, 'auto' or a function returning a number")
    if not value >= 0:
        raise ValueError("korasiku: edits must be a number of 0 or more")
    try:
        return float(value)
    except OverflowError:
        # The crate caps the count below half the length of the term.
        return float("inf")


def _name(value: str) -> str:
    if not re.fullmatch(r"[A-Za-z][A-Za-z0-9-]*", _string(value, "tag or attribute name")):
        raise ValueError("korasiku: a tag or attribute name must match [A-Za-z][A-Za-z0-9-]*")
    return value


def _escape(value: str) -> str:
    return html.escape(value).replace("&#x27;", "&#39;")


class Finder:
    """A prepared list of terms. Use build() once and search as many texts as you like."""

    __slots__ = ("_native",)

    def __init__(self, native: NativeFinder) -> None:
        self._native = native

    def find(self, text: str) -> list[Match]:
        """Return matches in order of start, longest first at the same start."""
        return self._native.find(_string(text, "text"))

    def parts(self, text: str) -> list[Part]:
        """Split the entire text into stretches. Overlapping matches share a stretch."""
        parts: list[Part] = []
        end = 0
        inside: list[Match] = []
        for match in self.find(text):
            if match.start >= end:
                if inside:
                    start = inside[0].start
                    parts.append(Part(text[start:end], start, end, inside))
                    inside = []
                if end < match.start:
                    parts.append(Part(text[end : match.start], end, match.start, []))
            inside.append(match)
            end = max(end, match.end)
        if inside:
            start = inside[0].start
            parts.append(Part(text[start:end], start, end, inside))
        if end < len(text):
            parts.append(Part(text[end:], end, len(text), []))
        return parts

    def replace(self, text: str, by: _Replacement) -> str:
        """Replace each match, skipping those that start inside an earlier replacement."""
        if not callable(by):
            _string(by, "replacement")
        pieces = []
        end = 0
        for match in self.find(text):
            if match.start < end:
                continue
            pieces.append(text[end : match.start])
            replacement = by(match, text[match.start : match.end]) if callable(by) else by
            pieces.append(_string(replacement, "replacement"))
            end = match.end
        pieces.append(text[end:])
        return "".join(pieces)

    def highlight(
        self,
        text: str,
        *,
        tag: str = "mark",
        class_name: str | None = None,
        attributes: _Attributes | None = None,
    ) -> str:
        """Escape the text as HTML and wrap each matched stretch in a tag."""
        _name(tag)
        if class_name is not None:
            _string(class_name, "class_name")
        if attributes is not None and not callable(attributes):
            raise TypeError("korasiku: attributes must be a function")
        pieces = []
        for part in self.parts(text):
            escaped = _escape(part.text)
            if not part.matches:
                pieces.append(escaped)
                continue
            attrs = {"class": class_name} if class_name else {}
            if attributes is not None:
                extra = attributes(part.matches[0])
                if not isinstance(extra, Mapping):
                    raise TypeError("korasiku: attributes must return a mapping")
                attrs.update(extra)
            written = "".join(
                f' {_name(key)}="{_escape(_string(value, "attribute value"))}"' for key, value in attrs.items()
            )
            pieces.append(f"<{tag}{written}>{escaped}</{tag}>")
        return "".join(pieces)


def build(
    terms: Iterable[str],
    *,
    whole_words: bool = True,
    ignore_case: bool = True,
    ignore_accents: bool = False,
    plurals: bool = False,
    overlap: Literal["longest", "all"] = "longest",
    edits: _Edits = 0,
    keep_capitals: bool = True,
) -> Finder:
    """Prepare a finder. Empty forms are skipped and the first spelling of each term wins."""
    if isinstance(terms, (str, bytes)) or not isinstance(terms, Iterable):
        raise TypeError("korasiku: terms must be an iterable of strings")
    words = list(terms)
    for index, term in enumerate(words):
        if not isinstance(term, str):
            raise TypeError(f"korasiku: term {index} must be a string")
    for name, flag in (
        ("whole_words", whole_words),
        ("ignore_case", ignore_case),
        ("ignore_accents", ignore_accents),
        ("plurals", plurals),
        ("keep_capitals", keep_capitals),
    ):
        if not isinstance(flag, bool):
            raise TypeError(f"korasiku: {name} must be a bool")
    _string(overlap, "overlap")
    allowed: _Edits
    if callable(edits):

        def limit(term: str) -> float:
            return _limit(edits(term))

        allowed = limit
    elif isinstance(edits, str) and edits == "auto":
        allowed = "auto"
    else:
        allowed = _limit(edits)
    return Finder(
        NativeFinder(words, whole_words, ignore_case, ignore_accents, plurals, overlap, allowed, keep_capitals)
    )


def find_once(
    text: str,
    terms: Iterable[str],
    *,
    whole_words: bool = True,
    ignore_case: bool = True,
    ignore_accents: bool = False,
    plurals: bool = False,
    overlap: Literal["longest", "all"] = "longest",
    edits: _Edits = 0,
    keep_capitals: bool = True,
) -> list[Match]:
    """Prepare the terms and search one text."""
    return build(
        terms,
        whole_words=whole_words,
        ignore_case=ignore_case,
        ignore_accents=ignore_accents,
        plurals=plurals,
        overlap=overlap,
        edits=edits,
        keep_capitals=keep_capitals,
    ).find(text)

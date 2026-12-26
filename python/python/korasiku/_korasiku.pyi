from collections.abc import Callable
from typing import Literal, final

__version__: str

@final
class Match:
    """A match in the original text. The first character is at start and the last at end - 1."""

    @property
    def term(self) -> str: ...
    @property
    def index(self) -> int: ...
    @property
    def start(self) -> int: ...
    @property
    def end(self) -> int: ...
    @property
    def edits(self) -> int: ...

@final
class NativeFinder:
    def __init__(
        self,
        terms: list[str],
        whole_words: bool,
        ignore_case: bool,
        ignore_accents: bool,
        plurals: bool,
        overlap: Literal["longest", "all"],
        edits: float | Literal["auto"] | Callable[[str], float],
        keep_capitals: bool,
    ) -> None: ...
    def find(self, text: str) -> list[Match]: ...

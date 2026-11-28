"""Hand ranking used by the "top X %" shortcut of the range editor (FR-023, D-023)."""

import threading
from abc import ABC, abstractmethod
from dataclasses import dataclass, field

from api.worker import EquitySource
from engine.ranges import HandRanking, hand_ranking


class RankingSource(ABC):
    """Where the API finds the hand ranking."""

    @abstractmethod
    def get(self) -> HandRanking: ...


@dataclass(frozen=True)
class FixedRanking(RankingSource):
    """A ranking given as is (tests)."""

    ranking: HandRanking

    def get(self) -> HandRanking:
        return self.ranking


@dataclass(eq=False)
class EquityRanking(RankingSource):
    """Ranking computed from the equity tensors on first use, then kept (the tensors are not)."""

    equity: EquitySource
    _ranking: HandRanking | None = field(default=None, init=False, repr=False)
    _lock: threading.Lock = field(default_factory=threading.Lock, init=False, repr=False)

    def get(self) -> HandRanking:
        with self._lock:
            if self._ranking is None:
                self._ranking = hand_ranking(self.equity.load())
            return self._ranking

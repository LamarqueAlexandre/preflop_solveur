"""Hand ranking by equity against one random hand, and "top X %" ranges (D-023).

The equity of class a against a random hand averages ``e2[a, b, c]`` over every
opponent b, weighted by how many combo triplets (a, b, c) exist: the dead third
hand c is random too, so it does not change the expectation. See
docs/notes/classement-mains.md.
"""

import math
from dataclasses import dataclass

import numpy as np
from numpy.typing import ArrayLike, NDArray

from engine.cards import CLASS_WEIGHTS
from engine.solver import EquityTables


@dataclass(frozen=True)
class HandRanking:
    """Hand classes from best to worst (``order``) and their equity against a random hand."""

    order: tuple[int, ...]
    equity: NDArray[np.float64]


def hand_ranking(tables: EquityTables) -> HandRanking:
    """Rank the classes of ``tables`` by all-in equity against one random hand; ties by index."""
    weights = tables.w.sum(axis=(1, 2))
    if not (weights > 0).all():
        raise ValueError("every hand class needs at least one possible opponent")
    equity = tables.we2.sum(axis=(1, 2)) / weights
    order = np.argsort(-equity, kind="stable")
    return HandRanking(order=tuple(int(h) for h in order), equity=equity)


def top_range(
    ranking: HandRanking, percent: float, combos: ArrayLike = CLASS_WEIGHTS
) -> NDArray[np.float64]:
    """Frequency of each class in the best ``percent`` % of the combos.

    Classes are taken whole in ranking order; the last one is taken in part so
    that the range holds exactly ``percent`` % of the combos.
    """
    if not (math.isfinite(percent) and 0.0 <= percent <= 100.0):
        raise ValueError(f"percent must be between 0 and 100, got {percent}")
    counts = np.asarray(combos, dtype=np.float64)
    if counts.shape != (len(ranking.order),):
        raise ValueError("one combo count per ranked class is needed")
    frequencies = np.zeros(len(counts))
    remaining = percent / 100.0 * float(counts.sum())
    for h in ranking.order:
        if remaining <= 0.0:
            break
        taken = min(float(counts[h]), remaining)
        frequencies[h] = taken / counts[h]
        remaining -= taken
    return frequencies

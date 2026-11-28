"""Hand ranking by equity against a random hand, and "top X %" ranges (FR-023, D-023)."""

from pathlib import Path

import numpy as np
import pytest

from engine.cards import CLASS_WEIGHTS, N_CLASSES, parse_class
from engine.equity.storage import DEFAULT_DIRECTORY, load_tensors
from engine.ranges import HandRanking, hand_ranking, top_range
from engine.solver import EquityTables


def strength_tables(strengths: list[float]) -> EquityTables:
    """Every triplet possible once; a beats b with probability s_a / (s_a + s_b)."""
    s = np.asarray(strengths, dtype=np.float64)
    n = len(s)
    a, b, c = s[:, None, None], s[None, :, None], s[None, None, :]
    e3 = np.broadcast_to(a / (a + b + c), (n, n, n)).copy()
    e2 = np.broadcast_to(a / (a + b), (n, n, n)).copy()
    return EquityTables.from_arrays(np.ones((n, n, n)), e3, e2)


# --- Ranking computed by hand ------------------------------------------------------------


def test_equity_against_a_random_hand_by_hand() -> None:
    # Strengths 3, 1, 2; every opponent equally likely, itself included.
    # class 0: (3/6 + 3/4 + 3/5) / 3, class 1: (1/4 + 1/2 + 1/3) / 3, class 2: (2/5 + 2/3 + 2/4) / 3
    ranking = hand_ranking(strength_tables([3.0, 1.0, 2.0]))
    assert ranking.equity == pytest.approx([1.85 / 3, (13 / 12) / 3, (47 / 30) / 3])
    assert ranking.order == (0, 2, 1)


def test_ranking_weights_opponents_by_their_combos() -> None:
    # Class 1 is twice as likely as class 0 to be the opponent: w[a, b, c] = 2 when b == 1.
    n = 2
    w = np.ones((n, n, n))
    for a in range(n):
        for b in range(n):
            for c in range(n):
                w[a, b, c] = 2.0 ** ((a == 1) + (b == 1) + (c == 1))
    s = np.array([3.0, 1.0])
    e2 = np.broadcast_to(s[:, None, None] / (s[:, None, None] + s[None, :, None]), (n, n, n))
    e3 = np.full((n, n, n), 1 / 3)
    ranking = hand_ranking(EquityTables.from_arrays(w, e3, e2.copy()))
    # Class 0 meets itself (weight 1) or class 1 (weight 2): (1/2 + 2 * 3/4) / 3.
    assert ranking.equity[0] == pytest.approx((0.5 + 2 * 0.75) / 3)


# --- Top X % -----------------------------------------------------------------------------


TOY = HandRanking(order=(0, 2, 1), equity=np.array([0.6, 0.3, 0.5]))
TOY_COMBOS = np.array([6.0, 4.0, 12.0])  # 22 combos in all


def test_top_range_takes_hands_in_order_and_splits_the_last_one() -> None:
    # 50 % of 22 combos = 11: class 0 whole (6), then 5 of the 12 combos of class 2.
    assert top_range(TOY, 50.0, TOY_COMBOS) == pytest.approx([1.0, 0.0, 5 / 12])


def test_top_range_bounds() -> None:
    assert top_range(TOY, 0.0, TOY_COMBOS) == pytest.approx([0.0, 0.0, 0.0])
    assert top_range(TOY, 100.0, TOY_COMBOS) == pytest.approx([1.0, 1.0, 1.0])


@pytest.mark.parametrize("percent", [-1.0, 100.5, float("nan")])
def test_top_range_rejects_a_percent_outside_0_100(percent: float) -> None:
    with pytest.raises(ValueError):
        top_range(TOY, percent, TOY_COMBOS)


def random_ranking(seed: int) -> HandRanking:
    order = np.random.default_rng(seed).permutation(N_CLASSES)
    return HandRanking(order=tuple(int(h) for h in order), equity=np.zeros(N_CLASSES))


@pytest.mark.parametrize("percent", [0.1, 5.0, 12.5, 33.3, 50.0, 99.9])
def test_top_range_holds_exactly_x_percent_of_the_1326_combos(percent: float) -> None:
    frequencies = top_range(random_ranking(1), percent)
    assert float(CLASS_WEIGHTS @ frequencies) == pytest.approx(percent / 100 * 1326)
    assert ((frequencies >= 0) & (frequencies <= 1)).all()
    assert np.count_nonzero((frequencies > 0) & (frequencies < 1)) <= 1


def test_top_ranges_are_nested() -> None:
    ranking = random_ranking(2)
    previous = np.zeros(N_CLASSES)
    for percent in np.linspace(0, 100, 41):
        current = top_range(ranking, float(percent))
        assert (current >= previous - 1e-12).all()
        previous = current


# --- Real tensors: published equities against a random hand ------------------------------


@pytest.mark.slow
@pytest.mark.skipif(
    not (Path(DEFAULT_DIRECTORY) / "manifest.json").is_file(), reason="no equity tensors"
)
def test_real_ranking_matches_published_equities() -> None:
    ranking = hand_ranking(EquityTables.from_stored(load_tensors(verify=False)))
    # PokerStove / Equilab, all-in preflop against one random hand.
    for hand, equity in {"AA": 0.852, "KK": 0.824, "72o": 0.346, "32o": 0.323}.items():
        assert ranking.equity[parse_class(hand)] == pytest.approx(equity, abs=0.005), hand
    assert ranking.order[0] == parse_class("AA")
    assert ranking.order[-1] == parse_class("32o")

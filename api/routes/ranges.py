"""Range-building helpers of the range editor (FR-023, D-023)."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, Query

from api.dependencies import get_ranking
from api.schemas import ErrorOut, TopHandOut, TopRangeOut
from engine.cards import format_class
from engine.ranges import HandRanking, top_range

router = APIRouter(prefix="/ranges", tags=["ranges"])

Ranking = Annotated[HandRanking, Depends(get_ranking)]
UNAVAILABLE: dict[int | str, dict[str, Any]] = {503: {"model": ErrorOut}}


@router.get("/top", response_model=TopRangeOut, responses=UNAVAILABLE)
def top(
    ranking: Ranking,
    percent: Annotated[float, Query(ge=0, le=100, description="Share of the 1326 combos")],
) -> TopRangeOut:
    """Best ``percent`` % of the hands by equity against a random hand; the last class
    taken may be partial so that the range holds exactly ``percent`` % of the combos."""
    frequencies = top_range(ranking, percent)
    return TopRangeOut(
        percent=percent,
        hands=[
            TopHandOut(hand=format_class(h), frequency=float(f)) for h, f in enumerate(frequencies)
        ],
    )

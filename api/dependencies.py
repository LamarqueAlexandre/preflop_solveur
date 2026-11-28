"""Request dependencies: state comes from the app, not a module global (principle VII)."""

from concurrent.futures import Executor
from dataclasses import dataclass

from fastapi import HTTPException, Request

from api.jobs import JobStore
from api.ranges import RankingSource
from api.training import TrainingSessionStore
from api.villain_strategies import VillainStrategyStore
from api.worker import EquitySource
from engine.library import SolutionStore
from engine.ranges import HandRanking


def get_store(request: Request) -> SolutionStore:
    """Solution store of the application handling ``request``."""
    store: SolutionStore = request.app.state.store
    return store


@dataclass(frozen=True)
class JobRuntime:
    """What on-demand jobs need: their store, the equity tables and the executor."""

    store: JobStore
    equity: EquitySource
    executor: Executor


def get_jobs(request: Request) -> JobRuntime:
    """Job runtime of the application; 503 when on-demand computations are off."""
    runtime: JobRuntime | None = getattr(request.app.state, "jobs", None)
    if runtime is None:
        raise HTTPException(503, "on-demand computations are not configured")
    return runtime


def get_villains(request: Request) -> VillainStrategyStore:
    """Saved villain strategies of the application; 503 when not configured."""
    villains: VillainStrategyStore | None = getattr(request.app.state, "villains", None)
    if villains is None:
        raise HTTPException(503, "saved villain strategies are not configured")
    return villains


def get_training(request: Request) -> TrainingSessionStore:
    """Training sessions of the application; 503 when not configured."""
    training: TrainingSessionStore | None = getattr(request.app.state, "training", None)
    if training is None:
        raise HTTPException(503, "training sessions are not configured")
    return training


def get_ranking(request: Request) -> HandRanking:
    """Hand ranking of the application (computed on first use); 503 when unavailable."""
    source: RankingSource | None = getattr(request.app.state, "ranking", None)
    if source is None:
        raise HTTPException(503, "hand ranking is not configured")
    try:
        return source.get()
    except (OSError, ValueError) as error:
        raise HTTPException(503, f"hand ranking unavailable: {error}") from None

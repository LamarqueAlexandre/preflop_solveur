"""Readable action labels (issue #90, D-025)."""

import pytest

from engine.game import Action, ActionKind, GameConfig, build_tree
from engine.game.labels import action_text, path_texts

DEPTHS = [3.0, 5.0, 8.0, 10.0, 12.5, 15.0, 20.0, 25.0]


@pytest.mark.parametrize(
    ("action", "raise_level", "text"),
    [
        (Action(ActionKind.FOLD, 0.0), 0, "Fold"),
        (Action(ActionKind.FOLD, 0.5), 2, "Fold"),
        (Action(ActionKind.CHECK, 1.0), 0, "Check"),
        (Action(ActionKind.CALL, 1.0), 0, "Limp"),
        (Action(ActionKind.CALL, 2.0), 1, "Call"),
        (Action(ActionKind.CALL, 6.0), 2, "Call"),
        (Action(ActionKind.CALL, 15.0), 3, "Call"),
        (Action(ActionKind.RAISE, 2.0), 0, "Raise 2 bb"),
        (Action(ActionKind.RAISE, 2.5), 0, "Raise 2,5 bb"),
        (Action(ActionKind.RAISE, 7.25), 1, "Raise 7,25 bb"),
        (Action(ActionKind.ALL_IN, 15.0), 0, "All-in 15 bb"),
        (Action(ActionKind.ALL_IN, 12.5), 2, "All-in 12,5 bb"),
    ],
)
def test_action_text(action: Action, raise_level: int, text: str) -> None:
    assert action_text(action, raise_level) == text


def test_amounts_are_rounded_to_the_hundredth() -> None:
    assert action_text(Action(ActionKind.RAISE, 2.0 / 3.0 * 10), 1) == "Raise 6,67 bb"


def texts(stack: float, node_id: str) -> list[str]:
    node = build_tree(GameConfig.equal_stacks(stack)).node(node_id)
    return [action_text(action, node.raise_level) for action in node.actions]


def test_known_spots() -> None:
    # BTN first in, push/fold depth: no sized open.
    assert texts(5.0, "root") == ["Fold", "Limp", "All-in 5 bb"]
    # BTN first in at 15bb, then the SB facing the open.
    assert texts(15.0, "root") == ["Fold", "Limp", "Raise 2 bb", "All-in 15 bb"]
    facing_open = texts(15.0, "R2.0")
    assert facing_open[:2] == ["Fold", "Call"]
    assert facing_open[-1] == "All-in 15 bb"
    # BTN limps, SB folds: the big blind checks or raises.
    assert texts(15.0, "C-F")[0] == "Check"
    # SB facing a BTN limp limps too (completes), at level 0.
    assert texts(15.0, "C")[:2] == ["Fold", "Limp"]


@pytest.mark.parametrize("stack", DEPTHS)
def test_texts_are_unique_at_every_node(stack: float) -> None:
    tree = build_tree(GameConfig.equal_stacks(stack))
    for node in tree:
        if node.is_terminal:
            continue
        node_texts = [action_text(action, node.raise_level) for action in node.actions]
        assert len(set(node_texts)) == len(node_texts), (node.id, node_texts)


@pytest.mark.parametrize("stack", DEPTHS)
def test_path_texts_match_the_tree(stack: float) -> None:
    """Naming a bare action sequence gives the labels read in the tree (no tree needed)."""
    tree = build_tree(GameConfig.equal_stacks(stack))
    for node in tree:
        path = tree.path(node.id)
        expected = [action_text(s.action, tree.node(s.node_id).raise_level) for s in path]
        assert path_texts([s.action for s in path]) == expected, node.id


def test_path_texts_of_an_empty_path() -> None:
    assert path_texts([]) == []


def test_next_level_after_a_path() -> None:
    """The actions available after a path are named at the level the path reaches."""
    tree = build_tree(GameConfig.equal_stacks(25.0))
    for node in tree:
        if node.is_terminal:
            continue
        path = [s.action for s in tree.path(node.id)]
        assert path_texts(path, next_actions=node.actions)[len(path) :] == [
            action_text(action, node.raise_level) for action in node.actions
        ], node.id

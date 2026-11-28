"""Readable action labels for the interface (issue #90, D-025).

The token of an action (``F``, ``C``, ``X``, ``R2.0``, ``A``) identifies it in
node ids and saved strategies and never changes. The readable label depends on
one piece of context, the raise level of the node: a call where nobody has
raised yet is a limp. Labels are in the interface language (French decimals).
"""

from collections.abc import Iterable, Sequence

from engine.game.tree import Action, ActionKind


def _amount(amount: float) -> str:
    """Amount in bb, at most two decimals, French decimal comma: 2.5 -> "2,5"."""
    text = f"{amount:.2f}".rstrip("0").rstrip(".")
    return text.replace(".", ",")


def action_text(action: Action, raise_level: int) -> str:
    """Label of ``action`` at a node of ``raise_level`` (0 unraised, 1 raised, ...).

    Fold, Check, Limp (call while unraised), Call, Raise <to> bb, All-in <to> bb;
    amounts are the actor's total contribution after the action.
    """
    match action.kind:
        case ActionKind.FOLD:
            return "Fold"
        case ActionKind.CHECK:
            return "Check"
        case ActionKind.CALL:
            return "Limp" if raise_level == 0 else "Call"
        case ActionKind.RAISE:
            return f"Raise {_amount(action.amount)} bb"
        case ActionKind.ALL_IN:
            return f"All-in {_amount(action.amount)} bb"


def _raises(action: Action) -> bool:
    # In the tree an all-in is always a raise: a covered player can only call.
    return action.kind in (ActionKind.RAISE, ActionKind.ALL_IN)


def path_texts(path: Sequence[Action], next_actions: Iterable[Action] = ()) -> list[str]:
    """Labels of the actions of ``path`` from the root, then of ``next_actions``.

    The raise level is recounted along the path, so no tree is needed (e.g. a
    stored training spot); ``next_actions`` are named at the level reached.
    """
    texts: list[str] = []
    level = 0
    for action in path:
        texts.append(action_text(action, level))
        if _raises(action):
            level += 1
    texts.extend(action_text(action, level) for action in next_actions)
    return texts

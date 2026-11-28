"""Actions and action paths of a tree, shaped for the API (labels come from the engine)."""

from typing import cast

from api.schemas import ActionOut, PathStepOut, PositionName
from engine.game import GameTree, action_text


def actions_out(tree: GameTree, node_id: str) -> list[ActionOut]:
    """Actions of a decision node, with their token, readable text and child."""
    node = tree.node(node_id)
    return [
        ActionOut(
            kind=action.kind.value,
            amount=action.amount,
            label=action.token,
            text=action_text(action, node.raise_level),
            child_id=child,
        )
        for action, child in zip(node.actions, node.children, strict=True)
    ]


def path_out(tree: GameTree, node_id: str) -> list[PathStepOut]:
    """Actions from the root to ``node_id`` (FR-022), with their readable text."""
    return [
        PathStepOut(
            node_id=step.node_id,
            actor=cast(PositionName, step.actor.name),
            kind=step.action.kind.value,
            amount=step.action.amount,
            label=step.action.token,
            text=action_text(step.action, tree.node(step.node_id).raise_level),
        )
        for step in tree.path(node_id)
    ]

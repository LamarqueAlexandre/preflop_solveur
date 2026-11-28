/**
 * Edits of a villain strategy in the range editor (FR-023): one row per action, one column
 * per hand class (engine order). Input arithmetic only; the engine validates on save (D-020).
 */

/** Frequencies: `strategy[action][hand]`, each in [0, 1]. */
export type Strategy = readonly (readonly number[])[];

/** Same tolerance as the engine's check of a strategy (`check_strategy`). */
export const SUM_TOLERANCE = 1e-9;

/**
 * With a rest action, that row receives what the other actions leave of each hand,
 * `max(0, 1 - others)`; without (`null`), the strategy is unchanged.
 */
export function withRest(strategy: Strategy, rest: number | null): Strategy {
  if (rest === null) return strategy;
  const columns = strategy[0]?.length ?? 0;
  const restRow = Array.from({ length: columns }, (_, h) => {
    const others = strategy.reduce((sum, row, a) => (a === rest ? sum : sum + (row[h] ?? 0)), 0);
    return Math.max(0, 1 - others);
  });
  return strategy.map((row, a) => (a === rest ? restRow : row));
}

/** Set `action` to `value` on the given hands (brush). */
export function paint(
  strategy: Strategy,
  action: number,
  hands: readonly number[],
  value: number,
  rest: number | null,
): Strategy {
  const painted = new Set(hands);
  return withRest(
    strategy.map((row, a) =>
      a === action ? row.map((v, h) => (painted.has(h) ? value : v)) : row,
    ),
    rest,
  );
}

/** Replace the whole row of `action` (top X %). */
export function setRow(
  strategy: Strategy,
  action: number,
  values: readonly number[],
  rest: number | null,
): Strategy {
  return withRest(
    strategy.map((row, a) => (a === action ? [...values] : row)),
    rest,
  );
}

/** `action` at 0 on every hand. */
export function clearRow(strategy: Strategy, action: number, rest: number | null): Strategy {
  return setRow(strategy, action, strategy[action]?.map(() => 0) ?? [], rest);
}

/** Hands in the range of `action` leave it and the others enter it: f becomes 1 - f. */
export function invertRow(strategy: Strategy, action: number, rest: number | null): Strategy {
  return setRow(strategy, action, strategy[action]?.map((v) => 1 - v) ?? [], rest);
}

/** Indices of the hands whose frequencies are outside [0, 1] or do not sum to 1. */
export function invalidHands(strategy: Strategy): number[] {
  const columns = strategy[0]?.length ?? 0;
  const invalid: number[] = [];
  for (let h = 0; h < columns; h++) {
    let sum = 0;
    let outOfBounds = false;
    for (const row of strategy) {
      const value = row[h] ?? 0;
      if (!(value >= -SUM_TOLERANCE && value <= 1 + SUM_TOLERANCE)) outOfBounds = true;
      sum += value;
    }
    if (outOfBounds || Math.abs(sum - 1) > SUM_TOLERANCE) invalid.push(h);
  }
  return invalid;
}

/** Whether two action lists have the same labels, in any order (reuse rule of D-020). */
export function sameActions(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return set.size === a.length && b.every((label) => set.has(label));
}

/** Rows of a saved strategy put in the order of `target` labels; `null` if they differ. */
export function reorderRows(
  labels: readonly string[],
  frequencies: Strategy,
  target: readonly string[],
): Strategy | null {
  if (!sameActions(labels, target)) return null;
  return target.map((label) => frequencies[labels.indexOf(label)] ?? []);
}

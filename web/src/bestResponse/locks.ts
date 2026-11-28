/**
 * Villain locks waiting for a best response (US3-1, D-024): one strategy per node, kept per
 * solution in `sessionStorage` so that several nodes can be locked one after the other.
 */

import { useCallback, useSyncExternalStore } from "react";
import type { PathStep, Position } from "../api/client";
import { POSITIONS } from "../api/client";

/** Villain strategy fixed at one node; rows in node action order, columns in node hand order. */
export interface Lock {
  nodeId: string;
  actor: Position;
  /** Actions from the root to the node, to show where the lock is. */
  history: PathStep[];
  /** Action labels of the node, in node order. */
  actions: string[];
  frequencies: number[][];
}

/** Locks of one solution, by node id. */
export type Locks = Readonly<Record<string, Lock>>;

const EMPTY: Locks = Object.freeze({});
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; locks: Locks }>();

function storageKey(fingerprint: string): string {
  return `preflop.locks.${fingerprint}`;
}

function parse(raw: string | null): Locks {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Locks) : EMPTY;
  } catch {
    return EMPTY;
  }
}

/** Locks of a solution; the same object as long as they do not change. */
export function readLocks(fingerprint: string): Locks {
  const raw = sessionStorage.getItem(storageKey(fingerprint));
  const cached = cache.get(fingerprint);
  if (cached && cached.raw === raw) return cached.locks;
  const locks = parse(raw);
  cache.set(fingerprint, { raw, locks });
  return locks;
}

function write(fingerprint: string, locks: Locks): void {
  if (Object.keys(locks).length === 0) sessionStorage.removeItem(storageKey(fingerprint));
  else sessionStorage.setItem(storageKey(fingerprint), JSON.stringify(locks));
  for (const listener of listeners) listener();
}

/** Lock `lock.nodeId`, replacing any earlier lock of that node. */
export function addLock(fingerprint: string, lock: Lock): void {
  write(fingerprint, { ...readLocks(fingerprint), [lock.nodeId]: lock });
}

/** Unlock one node. */
export function removeLock(fingerprint: string, nodeId: string): void {
  const { [nodeId]: _removed, ...rest } = readLocks(fingerprint);
  write(fingerprint, rest);
}

/** Players who may be the hero: those not locked anywhere (the engine refuses the others). */
export function heroCandidates(locks: Locks): Position[] {
  const locked = new Set(Object.values(locks).map((lock) => lock.actor));
  return POSITIONS.filter((position) => !locked.has(position));
}

/** Request body of `POST /best-response`. */
export function bestResponseRequest(fingerprint: string, hero: Position, locks: Locks) {
  return {
    fingerprint,
    hero,
    locks: Object.fromEntries(Object.values(locks).map((lock) => [lock.nodeId, lock.frequencies])),
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.storageArea === sessionStorage) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Locks of a solution, re-rendering when they change. */
export function useLocks(fingerprint: string): Locks {
  const snapshot = useCallback(() => readLocks(fingerprint), [fingerprint]);
  return useSyncExternalStore(subscribe, snapshot);
}

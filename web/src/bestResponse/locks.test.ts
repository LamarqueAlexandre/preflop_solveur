import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  addLock,
  bestResponseRequest,
  heroCandidates,
  type Lock,
  readLocks,
  removeLock,
  useLocks,
} from "./locks";

const FP = "f".repeat(64);
const OTHER = "e".repeat(64);

function lock(nodeId: string, actor: Lock["actor"], value = 1): Lock {
  return {
    nodeId,
    actor,
    history: [],
    actions: ["F", "A"],
    frequencies: [
      [1 - value, 1],
      [value, 0],
    ],
  };
}

describe("locks", () => {
  it("starts empty and keeps the same object while nothing changes", () => {
    expect(readLocks(FP)).toEqual({});
    expect(readLocks(FP)).toBe(readLocks(FP));
  });

  it("adds, replaces and removes the lock of a node", () => {
    addLock(FP, lock("root", "BTN", 1));
    addLock(FP, lock("R2", "BB"));
    addLock(FP, lock("root", "BTN", 0.5));
    expect(Object.keys(readLocks(FP))).toEqual(["root", "R2"]);
    expect(readLocks(FP).root?.frequencies).toEqual([
      [0.5, 1],
      [0.5, 0],
    ]);
    removeLock(FP, "root");
    expect(Object.keys(readLocks(FP))).toEqual(["R2"]);
    removeLock(FP, "R2");
    expect(sessionStorage.length).toBe(0);
  });

  it("keeps the locks of each solution apart", () => {
    addLock(FP, lock("root", "BTN"));
    expect(readLocks(OTHER)).toEqual({});
  });

  it("ignores unreadable stored data", () => {
    sessionStorage.setItem(`preflop.locks.${FP}`, "{not json");
    expect(readLocks(FP)).toEqual({});
  });

  it("offers as hero only the players locked nowhere", () => {
    expect(heroCandidates({})).toEqual(["BTN", "SB", "BB"]);
    expect(heroCandidates({ root: lock("root", "BTN"), R2: lock("R2", "BB") })).toEqual(["SB"]);
  });

  it("builds the request body of the API, keyed by node", () => {
    const locks = { root: lock("root", "BTN") };
    expect(bestResponseRequest(FP, "SB", locks)).toEqual({
      fingerprint: FP,
      hero: "SB",
      locks: { root: locks.root.frequencies },
    });
  });

  it("re-renders its users when a lock changes", () => {
    const { result } = renderHook(() => useLocks(FP));
    expect(result.current).toEqual({});
    act(() => addLock(FP, lock("root", "BTN")));
    expect(Object.keys(result.current)).toEqual(["root"]);
  });
});

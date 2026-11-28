/** Display timing of a node, for SC-004 (grid shown less than 1 s after the selection). */

import { useEffect, useRef } from "react";

/** Prefix of the `performance` measures, visible in the browser's performance panel. */
export const NODE_MEASURE_PREFIX = "SC-004";

/**
 * Measure the time from the first render with a new `key` (the URL of the node just
 * selected) until the frame after the node is shown (`ready`). The result is a
 * `performance.measure` entry, also logged to the console in development.
 */
export function useNodeTiming(key: string, ready: boolean): void {
  const timing = useRef<{ key: string; start: number; done: boolean } | null>(null);
  if (timing.current?.key !== key) {
    timing.current = { key, start: performance.now(), done: false };
  }
  useEffect(() => {
    const current = timing.current;
    if (!ready || !current || current.done || current.key !== key) return;
    const frame = requestAnimationFrame(() => {
      current.done = true;
      const end = performance.now();
      performance.measure(`${NODE_MEASURE_PREFIX} ${key}`, { start: current.start, end });
      if (import.meta.env.DEV) {
        console.info(`[${NODE_MEASURE_PREFIX}] ${key} : ${Math.round(end - current.start)} ms`);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [key, ready]);
}

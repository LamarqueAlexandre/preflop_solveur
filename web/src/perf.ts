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

/** Prefix of the best response measure, for SC-005 (result shown less than 5 s after launch). */
export const BEST_RESPONSE_MEASURE_PREFIX = "SC-005";

const BEST_RESPONSE_START = `${BEST_RESPONSE_MEASURE_PREFIX} start`;

/** Mark the launch of a best response, just before the request is sent. */
export function markBestResponseStart(): void {
  performance.clearMarks(BEST_RESPONSE_START);
  performance.mark(BEST_RESPONSE_START);
}

/**
 * Measure from the launch mark to the frame after the result of `jobId` is shown (`ready`).
 * Nothing is measured without a launch mark, e.g. after reloading a finished job.
 */
export function useBestResponseTiming(jobId: string, ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => {
      if (performance.getEntriesByName(BEST_RESPONSE_START, "mark").length === 0) return;
      const measure = performance.measure(`${BEST_RESPONSE_MEASURE_PREFIX} ${jobId}`, {
        start: BEST_RESPONSE_START,
      });
      performance.clearMarks(BEST_RESPONSE_START);
      if (import.meta.env.DEV) {
        console.info(
          `[${BEST_RESPONSE_MEASURE_PREFIX}] ${jobId} : ${Math.round(measure.duration)} ms`,
        );
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [jobId, ready]);
}

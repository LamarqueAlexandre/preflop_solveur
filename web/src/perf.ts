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

/** Name of the mark that starts a measure with this prefix. */
function startMark(prefix: string): string {
  return `${prefix} start`;
}

/** Mark the start of a measure, e.g. just before a request is sent. */
function markStart(prefix: string): void {
  performance.clearMarks(startMark(prefix));
  performance.mark(startMark(prefix));
}

/**
 * Measure from the start mark of `prefix` to the frame after `key` is shown (`ready`).
 * Nothing is measured without a start mark, e.g. after reloading the page.
 */
function useTimingSinceMark(prefix: string, key: string, ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => {
      const start = startMark(prefix);
      if (performance.getEntriesByName(start, "mark").length === 0) return;
      const measure = performance.measure(`${prefix} ${key}`, { start });
      performance.clearMarks(start);
      if (import.meta.env.DEV) {
        console.info(`[${prefix}] ${key} : ${Math.round(measure.duration)} ms`);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [prefix, key, ready]);
}

/** Prefix of the best response measure, for SC-005 (result shown less than 5 s after launch). */
export const BEST_RESPONSE_MEASURE_PREFIX = "SC-005";

/** Mark the launch of a best response, just before the request is sent. */
export function markBestResponseStart(): void {
  markStart(BEST_RESPONSE_MEASURE_PREFIX);
}

/** Measure from the launch mark to the frame after the result of `jobId` is shown (`ready`). */
export function useBestResponseTiming(jobId: string, ready: boolean): void {
  useTimingSinceMark(BEST_RESPONSE_MEASURE_PREFIX, jobId, ready);
}

/** Prefix of the training measure, for SC-008 (next spot shown less than 300 ms after the click). */
export const TRAINING_SPOT_MEASURE_PREFIX = "SC-008";

/** Mark the request for the next training spot, when "next spot" is clicked. */
export function markTrainingSpotStart(): void {
  markStart(TRAINING_SPOT_MEASURE_PREFIX);
}

/** Measure from the "next spot" mark to the frame after the spot `key` is shown (`ready`). */
export function useTrainingSpotTiming(key: string, ready: boolean): void {
  useTimingSinceMark(TRAINING_SPOT_MEASURE_PREFIX, key, ready);
}

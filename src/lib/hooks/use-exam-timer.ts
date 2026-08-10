"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Drives the examination countdown from a dedicated web worker so the clock keeps
 * accurate time while the tab is backgrounded or throttled.
 */
export function useExamTimer(endsAtMs: number | null, onExpire: () => void) {
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const expireRef = useRef(onExpire);
  expireRef.current = onExpire;

  useEffect(() => {
    if (endsAtMs === null) return;
    const worker = new Worker("/workers/exam-timer.js");

    worker.onmessage = (event: MessageEvent<{ type: string; remainingSeconds?: number }>) => {
      if (event.data.type === "tick" && typeof event.data.remainingSeconds === "number") {
        setRemainingSeconds(event.data.remainingSeconds);
      } else if (event.data.type === "expired") {
        expireRef.current();
      }
    };

    worker.postMessage({ type: "start", endsAt: endsAtMs });

    return () => {
      worker.postMessage({ type: "stop" });
      worker.terminate();
    };
  }, [endsAtMs]);

  return remainingSeconds;
}

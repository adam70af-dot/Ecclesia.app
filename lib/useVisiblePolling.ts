"use client";

import { useEffect, useEffectEvent } from "react";

export function useVisiblePolling(
  refresh: (signal: AbortSignal) => Promise<void>,
  intervalMs = 15_000,
) {
  const refreshLatest = useEffectEvent(refresh);

  useEffect(() => {
    const controller = new AbortController();
    let running = false;

    async function run() {
      if (running || document.visibilityState !== "visible") return;
      running = true;
      try {
        await refreshLatest(controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Automatic refresh failed.", error);
        }
      } finally {
        running = false;
      }
    }

    const intervalId = window.setInterval(() => void run(), intervalMs);
    const onVisibilityChange = () => void run();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      controller.abort();
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [intervalMs]);
}

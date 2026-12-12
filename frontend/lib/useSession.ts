"use client";

import { useEffect } from "react";
import { useStore } from "./store";

/** Restore the signed-in session (via the refresh cookie) and load the user's data. */
export function useBoot(enabled = true) {
  const status = useStore((s) => s.status);
  const init = useStore((s) => s.init);
  useEffect(() => {
    if (enabled) void init();
  }, [enabled, init]);
  return status;
}

/** Keep results, contacts, automations and activity fresh while a page is open. */
export function useLive(intervalMs = 15000) {
  const status = useStore((s) => s.status);
  const refreshLive = useStore((s) => s.refreshLive);
  useEffect(() => {
    if (status !== "ready") return;
    void refreshLive();
    const t = setInterval(() => { if (!document.hidden) void refreshLive(); }, intervalMs);
    const onVis = () => { if (!document.hidden) void refreshLive(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, [status, refreshLive, intervalMs]);
}

"use client";

import { useSyncExternalStore } from "react";

const KEY = "askly-ai-panel";
const listeners = new Set<() => void>();
const read = () => { try { return localStorage.getItem(KEY) !== "closed"; } catch { return true; } };

/** Open / closed state of the Askly AI side panel, remembered between visits. */
export function useAiPanel(): [boolean, (v: boolean) => void] {
  const open = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    read,
    () => true,
  );
  const set = (v: boolean) => {
    try { localStorage.setItem(KEY, v ? "open" : "closed"); } catch { /* storage blocked */ }
    listeners.forEach((l) => l());
  };
  return [open, set];
}

"use client";

import { useSyncExternalStore } from "react";

const KEY = "askly-color-mode";
const listeners = new Set<() => void>();

const read = () => typeof document !== "undefined" && document.documentElement.classList.contains("dark");

/** Light / dark mode: a class on <html>, remembered in localStorage (a UI preference, not account data). */
export function useColorMode() {
  const dark = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    read,
    () => false,
  );
  const setDark = (on: boolean) => {
    document.documentElement.classList.toggle("dark", on);
    try { localStorage.setItem(KEY, on ? "dark" : "light"); } catch { /* storage blocked: still works for this tab */ }
    listeners.forEach((l) => l());
  };
  return { dark, setDark };
}

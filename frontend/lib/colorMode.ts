"use client";

import { useSyncExternalStore } from "react";

export type ColorModeSetting = "light" | "dark" | "system";

const KEY = "formora-color-mode";
const listeners = new Set<() => void>();
const media = () => (typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)") : null);

function readSetting(): ColorModeSetting {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "system" ? v : "light";
  } catch { return "light"; }
}
const isDark = (s: ColorModeSetting) => s === "dark" || (s === "system" && !!media()?.matches);
const apply = () => document.documentElement.classList.toggle("dark", isDark(readSetting()));

let watching = false;
function watchSystem() {
  if (watching) return;
  watching = true;
  media()?.addEventListener("change", () => { apply(); listeners.forEach((l) => l()); });
}

/** Light / dark / follow-the-system. A class on <html>, remembered in localStorage (a UI preference, not account data). */
export function useColorMode() {
  const subscribe = (cb: () => void) => { watchSystem(); listeners.add(cb); return () => { listeners.delete(cb); }; };
  const mode = useSyncExternalStore(subscribe, readSetting, () => "light" as ColorModeSetting);
  const dark = useSyncExternalStore(subscribe, () => document.documentElement.classList.contains("dark"), () => false);
  const setMode = (m: ColorModeSetting) => {
    try { localStorage.setItem(KEY, m); } catch { /* storage blocked: still works for this tab */ }
    apply();
    listeners.forEach((l) => l());
  };
  return { dark, mode, setMode, setDark: (on: boolean) => setMode(on ? "dark" : "light") };
}

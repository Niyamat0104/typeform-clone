"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useColorMode, type ColorModeSetting } from "@/lib/colorMode";
import { cn } from "@/components/ui/ui";

/** Small icon button that flips between light and dark (for headers). */
export function ColorModeToggle({ className = "" }: { className?: string }) {
  const { dark, setDark } = useColorMode();
  return (
    <button onClick={() => setDark(!dark)} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"}
      className={cn("flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-lilac/60", className)}>
      {dark ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}

const OPTIONS: { id: ColorModeSetting; label: string; Icon: typeof Sun }[] = [
  { id: "light", label: "Light", Icon: Sun },
  { id: "dark", label: "Dark", Icon: Moon },
  { id: "system", label: "System", Icon: Monitor },
];

/** Light / Dark / System choice for the settings page. */
export function ColorModePicker() {
  const { mode, setMode } = useColorMode();
  return (
    <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-3">
      {OPTIONS.map(({ id, label, Icon }) => (
        <button key={id} role="radio" aria-checked={mode === id} onClick={() => setMode(id)}
          className={cn("flex flex-col items-center gap-2 rounded-xl border px-4 py-4 text-[14px] transition", mode === id ? "border-plum-600 bg-lilac font-medium" : "border-line hover:bg-lilac/50")}>
          <Icon size={20} /> {label}
        </button>
      ))}
    </div>
  );
}

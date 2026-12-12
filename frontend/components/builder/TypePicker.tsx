"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { FieldType } from "@/lib/types";
import { TYPES, TYPE_BY_ID } from "@/lib/questionTypes";
import { cn } from "@/components/ui/ui";

/** Question-type dropdown with a search box and an icon chip for every type (replaces the native select). */
export function TypePicker({ value, onChange }: { value: FieldType; onChange: (t: FieldType) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const meta = TYPE_BY_ID[value];

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const list = TYPES.filter((t) => t.label.toLowerCase().includes(q.trim().toLowerCase()));
  const chip = "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-lilac-border/70";

  return (
    <div ref={box} className="relative">
      <button type="button" aria-label="Question type" aria-haspopup="listbox" aria-expanded={open}
        onClick={() => { setOpen((o) => !o); setQ(""); }}
        className="flex h-12 w-full items-center gap-3 rounded-xl border border-line bg-surface px-2.5 text-left text-[16px] text-ink/70 shadow-sm outline-none focus-visible:border-plum-500">
        <span className={chip}><meta.icon size={17} style={{ color: meta.color }} /></span>
        <span className="flex-1 truncate">{meta.label}</span>
        <ChevronDown size={16} className={cn("transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-line bg-surface shadow-xl">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
            <Search size={15} className="text-ink/50" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search question types"
              className="w-full bg-transparent text-[14px] outline-none placeholder:text-ink/40" />
          </div>
          <ul role="listbox" className="max-h-[340px] overflow-y-auto py-1.5">
            {list.map((t) => (
              <li key={t.type} role="option" aria-selected={t.type === value}>
                <button type="button" onClick={() => { onChange(t.type); setOpen(false); }}
                  className={cn("flex w-full items-center gap-3 px-3 py-1.5 text-left text-[15px] hover:bg-lilac", t.type === value && "bg-lilac/70")}>
                  <span className={chip}><t.icon size={17} style={{ color: t.color }} /></span>
                  {t.label}
                </button>
              </li>
            ))}
            {!list.length && <li className="px-4 py-3 text-[13px] text-ink/50">No matching question type</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

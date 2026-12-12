"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { plain } from "@/lib/logic";
import { cn } from "@/components/ui/ui";
import type { Sel } from "./Outline";

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  onAddEnding: (redirect: boolean) => void;
}

/** The "Endings" card of the left rail. */
export function EndingsPanel({ form, sel, setSel, update, onAddEnding }: Props) {
  const [endMenu, setEndMenu] = useState(false);
  return (
    <section className="max-h-[40%] shrink-0 overflow-y-auto rounded-2xl border border-line bg-surface p-3" aria-label="Endings">
        <div>
        <div className="mb-1.5 flex items-center justify-between px-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">Endings</h3>
          <div className="relative">
            <button onClick={() => setEndMenu((v) => !v)} aria-label="Add ending" className="rounded p-1 text-plum-600 hover:bg-lilac"><Plus size={15} /></button>
            {endMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setEndMenu(false)} />
                <div className="absolute right-0 z-40 w-48 overflow-hidden rounded-lg bg-surface py-1 text-[13px] shadow-xl ring-1 ring-black/5" onClick={() => setEndMenu(false)}>
                  <button onClick={() => onAddEnding(false)} className="block w-full px-3 py-2 text-left hover:bg-lilac">Add ending</button>
                  <button onClick={() => onAddEnding(true)} className="block w-full px-3 py-2 text-left hover:bg-lilac">Redirect to URL</button>
                </div>
              </>
            )}
          </div>
        </div>
        {form.endings.map((e, i) => (
          <div key={e.id} className={cn("group flex items-center gap-2 rounded-lg border px-2 py-2", sel.kind === "ending" && sel.id === e.id ? "border-plum-500 bg-lilac" : "border-transparent hover:bg-lilac/60")}>
            <button onClick={() => setSel({ kind: "ending", id: e.id })} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Edit ending ${i + 1}`}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-[12px] text-white">{e.kind === "redirect" ? "↗" : "✓"}</span>
              <span className="truncate text-[13px]">{e.kind === "redirect" ? `Redirect: ${e.redirectUrl || "set URL"}` : plain(e.title)}</span>
            </button>
            {form.endings.length > 1 && (
              <button aria-label="Delete ending" className="text-ink/40 opacity-0 hover:text-red-600 group-hover:opacity-100"
                onClick={() => { update((f) => { f.endings = f.endings.filter((x) => x.id !== e.id); f.logic.forEach((l) => { l.rules.forEach((r) => (r.actions = r.actions.filter((a) => a.target !== e.id))); if (l.otherwise === e.id) l.otherwise = undefined; }); }); setSel({ kind: "field", id: form.pages[0].fields[0].id }); }}>
                <Trash2 size={13} />
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

"use client";

import { ChevronDown, LayoutList } from "lucide-react";
import type { Form } from "@/lib/types";
import type { DragEntry } from "@/lib/dragEntry";
import { Outline, type Sel } from "./Outline";
import { EndingsPanel } from "./EndingsPanel";
import { AskAiBar } from "./AskAiBar";

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  onAdd: () => void;
  onDropEntry: (entry: DragEntry, beforeFieldId: string | null) => void;
  onAddEnding: (redirect: boolean) => void;
}

/** Left column: mode, pages, endings and the AI helper. */
export function LeftRail({ form, sel, setSel, update, onAdd, onDropEntry, onAddEnding }: Props) {
  return (
    <div className="flex min-h-0 w-full shrink-0 flex-col gap-3 md:w-[300px]">
      <div className="relative shrink-0">
        <LayoutList size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/60" />
        <select aria-label="Form mode" defaultValue="universal" className="w-full appearance-none rounded-2xl border border-line bg-surface py-3 pl-10 pr-9 text-[14px] font-medium outline-none focus:border-plum-500">
          <option value="universal">Universal mode</option>
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink/50" />
      </div>
      <Outline form={form} sel={sel} setSel={setSel} update={update} onAdd={onAdd} onDropEntry={onDropEntry} />
      <EndingsPanel form={form} sel={sel} setSel={setSel} update={update} onAddEnding={onAddEnding} />
      <AskAiBar form={form} update={update} />
    </div>
  );
}

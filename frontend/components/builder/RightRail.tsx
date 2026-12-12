"use client";

import { GitBranch, Plus } from "lucide-react";
import type { Form } from "@/lib/types";
import type { Sel } from "./Outline";

/** The "Logic" card under the settings panel: opens the rule editor for the selected page. */
export function LogicCard({ form, sel, openLogic }: { form: Form; sel: Sel; openLogic: (pageId: string) => void }) {
  const page =
    sel.kind === "field" ? form.pages.find((p) => p.fields.some((f) => f.id === sel.id))
    : sel.kind === "ending" ? form.pages[form.pages.length - 1]
    : undefined;
  const rules = page ? (form.logic.find((l) => l.pageId === page.id)?.rules.length ?? 0) : 0;
  return (
    <div className="flex shrink-0 items-center justify-between rounded-2xl border border-line bg-surface px-5 py-3.5">
      <div>
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><GitBranch size={15} /> Logic</h2>
        <p className="text-[12px] text-ink/50">{!page ? "Select a question" : rules ? `${rules} rule${rules === 1 ? "" : "s"} on this page` : "No rules on this page"}</p>
      </div>
      <button disabled={!page} onClick={() => page && openLogic(page.id)} aria-label="Add or edit logic" className="rounded-lg border border-line p-2 text-plum-600 hover:bg-lilac disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}

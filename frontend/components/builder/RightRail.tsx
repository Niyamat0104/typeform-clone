"use client";

import { MessageSquare, Plus } from "lucide-react";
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
    <div className="flex shrink-0 items-center justify-between rounded-2xl bg-ink/[0.035] px-5 py-4">
      <div>
        <h2 className="flex items-center gap-2 text-[15px] font-semibold">Logic</h2>
        <p className="text-[12px] text-ink/50">{!page ? "Select a question" : rules ? `${rules} rule${rules === 1 ? "" : "s"} on this page` : "No rules on this page"}</p>
      </div>
      <button disabled={!page} onClick={() => page && openLogic(page.id)} aria-label="Add or edit logic" className="rounded-lg border border-line bg-surface p-2.5 text-ink hover:bg-lilac disabled:opacity-40"><Plus size={16} /></button>
    </div>
  );
}

/** Placeholder card, comments are a team feature that isn't built yet. */
export function CommentsCard() {
  return (
    <div className="flex shrink-0 items-center justify-between rounded-2xl bg-ink/[0.035] px-5 py-4" title="Team comments are coming soon">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold"><MessageSquare size={15} /> Comments</h2>
      <span className="rounded-full bg-lilac px-2.5 py-0.5 text-[11px] font-medium text-plum-600">Coming soon</span>
    </div>
  );
}

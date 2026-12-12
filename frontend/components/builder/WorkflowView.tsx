"use client";

import Link from "next/link";
import { useState } from "react";
import { Palette, Play, Settings, Variable } from "lucide-react";
import { useForm } from "@/lib/useForm";
import { useStore } from "@/lib/store";
import { Chip, cn } from "@/components/ui/ui";
import { LogicEditor } from "./LogicEditor";
import { SettingsModal } from "./SettingsModal";
import { FlowCanvas } from "./workflow/FlowCanvas";
import { ActionsPanel } from "./workflow/ActionsPanel";
import { ScoringPanel } from "./workflow/ScoringPanel";
import { VariablesPanel } from "./workflow/VariablesPanel";

type Tab = "logic" | "scoring" | "tagging" | "quiz";
const TABS: { id: Tab; label: string; soon?: boolean }[] = [
  { id: "logic", label: "Logic" }, { id: "scoring", label: "Scoring" }, { id: "tagging", label: "Tagging" }, { id: "quiz", label: "Outcome quiz", soon: true },
];

/** Workflow tab: logic map, scoring, tagging and the actions that run after a submission. */
export function WorkflowView({ id }: { id: string }) {
  const { form, update } = useForm(id);
  const automations = useStore((s) => s.automations);
  const [tab, setTab] = useState<Tab>("logic");
  const [logicPage, setLogicPage] = useState<string | null>(null);
  const [vars, setVars] = useState(false);
  const [settings, setSettings] = useState(false);
  if (!form) return null;
  const tagged = automations.filter((a) => a.formId === form.id && a.action === "tag");

  const icon = "flex h-9 w-9 items-center justify-center rounded-lg text-ink/70 hover:bg-lilac";
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 bg-surface p-3 md:flex-row">
      <section className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl bg-paper">
        <div className="flex shrink-0 items-center gap-1 border-b border-line bg-surface px-4 py-2.5">
          {TABS.map((t) => (
            <button key={t.id} disabled={t.soon} onClick={() => setTab(t.id)} aria-current={tab === t.id}
              className={cn("flex items-center gap-1.5 rounded-lg px-3 py-2 text-[15px] disabled:opacity-45", tab === t.id ? "bg-paper font-medium" : "text-ink/70 hover:bg-lilac")}>
              {t.label}{t.soon && <Chip>Soon</Chip>}
            </button>
          ))}
          <span className="mx-2 h-5 w-px bg-line" />
          <a href={`/f/${form.share.slug}?preview=1`} target="_blank" rel="noreferrer" aria-label="Preview form" title="Preview form" className={icon}><Play size={16} /></a>
          <button onClick={() => setVars((v) => !v)} aria-label="Variables" title="Variables" aria-pressed={vars} className={cn(icon, vars && "bg-lilac text-plum-600")}><Variable size={16} /></button>
          <Link href={`/forms/${id}/create`} aria-label="Design" title="Design" className={icon}><Palette size={16} /></Link>
          <button onClick={() => setSettings(true)} aria-label="Form settings" title="Form settings" className={icon}><Settings size={16} /></button>
        </div>

        {vars && (
          <div className="absolute right-4 top-16 z-20 w-[340px] rounded-2xl border border-line bg-surface p-4 shadow-xl" role="dialog" aria-label="Variables">
            <h3 className="mb-3 text-[15px] font-medium">Variables</h3>
            <VariablesPanel form={form} update={update} />
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-auto">
          {tab === "logic" && <FlowCanvas form={form} update={update} openLogic={setLogicPage} />}
          {tab === "scoring" && (
            <div className="mx-auto max-w-xl p-8"><div className="rounded-2xl border border-line bg-surface p-6"><h2 className="mb-1 text-[18px]">Scoring</h2>
              <p className="mb-4 text-[14px] text-ink/60">Give choices points and show the total.</p><ScoringPanel form={form} update={update} /></div></div>
          )}
          {tab === "tagging" && (
            <div className="mx-auto max-w-xl p-8"><div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="mb-1 text-[18px]">Tagging</h2>
              <p className="mb-4 text-[14px] text-ink/60">Tag contacts automatically based on how they answer. Tagging rules are set up as automations.</p>
              {tagged.length ? <ul className="mb-4 space-y-1.5">{tagged.map((a) => <li key={a.id} className="rounded-lg bg-lilac px-3 py-2 text-[14px]">{a.name}</li>)}</ul> : <p className="mb-4 text-[14px] text-ink/50">No tagging automations on this form yet.</p>}
              <Link href="/automations" className="text-[14px] font-medium text-plum-600 underline">Manage automations</Link>
            </div></div>
          )}
        </div>
      </section>

      <ActionsPanel form={form} update={update} />
      <LogicEditor form={form} pageId={logicPage} onClose={() => setLogicPage(null)} update={update} />
      <SettingsModal key={settings ? "o" : "c"} form={form} update={update} open={settings} onClose={() => setSettings(false)} />
    </div>
  );
}

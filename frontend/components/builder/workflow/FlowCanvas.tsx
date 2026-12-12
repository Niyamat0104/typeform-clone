"use client";

import { useState } from "react";
import { ArrowRight, Download, GitBranch, Plus } from "lucide-react";
import type { Form } from "@/lib/types";
import { TYPE_BY_ID } from "@/lib/questionTypes";
import { OP_SYMBOL, allFields, plain } from "@/lib/logic";
import { cn } from "@/components/ui/ui";
import { ParamsPanel } from "./ParamsPanel";

interface Props { form: Form; update: (fn: (f: Form) => void) => void; openLogic: (pageId: string) => void }

const Arrow = () => <ArrowRight size={22} className="shrink-0 text-ink/35" aria-hidden />;

/** Horizontal map of the form: URL parameters feed in, questions flow through, endings finish. */
export function FlowCanvas({ form, update, openLogic }: Props) {
  const [paramsOpen, setParamsOpen] = useState(form.hiddenFields.length > 0);
  const fields = allFields(form);

  const target = (id?: string) => {
    const e = form.endings.findIndex((x) => x.id === id);
    if (e >= 0) return `Ending ${e + 1}`;
    const i = form.pages.findIndex((x) => x.id === id);
    return i >= 0 ? `Question ${i + 1}` : "?";
  };
  const rulesOf = (pageId: string) =>
    (form.logic.find((l) => l.pageId === pageId)?.rules ?? []).map((r) => {
      const jump = r.actions.find((a) => a.type === "jump");
      const c = r.conditions[0];
      const f = c?.ref.startsWith("field:") ? fields.find((x) => x.id === c.ref.slice(6)) : undefined;
      const val = f?.choices?.find((ch) => ch.id === c?.value)?.label ?? c?.value;
      return { id: r.id, text: `If ${(f?.title ?? c?.ref.split(":")[1] ?? "").slice(0, 22)} ${c ? OP_SYMBOL[c.op] : ""} ${val ?? ""}`.trim(), jump: jump ? target(jump.target) : undefined };
    });

  return (
    <div className="flex h-full min-h-0 items-center gap-8 overflow-auto px-10 py-10">
      <section className="w-[320px] shrink-0 self-center rounded-2xl border border-dashed border-line bg-surface/60 p-6" aria-label="Pull data in">
        <Download size={22} className="text-ink/70" />
        <h2 className="mt-5 text-[19px]">Pull data in</h2>
        <p className="mt-3 text-[15px] leading-relaxed text-ink/60">Track sources, identify respondents, and personalize the form content and flow with URL parameters.</p>
        {paramsOpen
          ? <div className="mt-4"><ParamsPanel form={form} update={update} /></div>
          : <button onClick={() => setParamsOpen(true)} aria-label="Add URL parameter" className="mt-6 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface hover:bg-lilac"><Plus size={18} /></button>}
      </section>

      <div className="flex shrink-0 items-center gap-6">
        {form.welcome.enabled && (<><Node tone="bg-ink/70" label="Welcome screen" sub={plain(form.welcome.title)} /><Arrow /></>)}
        {form.pages.map((p, i) => {
          const f = p.fields[0]; const m = TYPE_BY_ID[f.type]; const rules = rulesOf(p.id);
          const otherwise = form.logic.find((l) => l.pageId === p.id)?.otherwise;
          return (
            <div key={p.id} className="flex items-center gap-6">
              <button onClick={() => openLogic(p.id)} aria-label={`Edit logic for question ${i + 1}`}
                className="w-[250px] rounded-2xl border border-line bg-surface p-4 text-left transition hover:shadow-md">
                <span className="flex items-center gap-2">
                  <span className="flex h-8 items-center gap-1.5 rounded-lg px-2 text-[13px] text-white" style={{ background: m.color }}><m.icon size={14} />{i + 1}</span>
                </span>
                <span className="mt-3 line-clamp-2 block min-h-[40px] text-[15px] leading-snug">{plain(f.title) || "…"}</span>
                {(rules.length > 0 || otherwise) ? (
                  <span className="mt-3 block space-y-1 rounded-lg bg-lilac px-3 py-2 text-[12px]">
                    {rules.map((r) => <span key={r.id} className="block text-ink/70">{r.text}{r.jump && <span className="ml-1 inline-flex items-center gap-1 font-medium text-plum-600"><GitBranch size={11} />{r.jump}</span>}</span>)}
                    {otherwise && <span className="block text-ink/60">Otherwise → {target(otherwise)}</span>}
                  </span>
                ) : <span className="mt-3 flex items-center gap-1 text-[12px] text-plum-600"><Plus size={12} /> Add logic</span>}
              </button>
              <Arrow />
            </div>
          );
        })}
        <div className="flex flex-col gap-4">
          {form.endings.map((e, i) => <Node key={e.id} tone="bg-emerald-600" label={`Ending ${i + 1}${e.kind === "redirect" ? " · redirect" : ""}`} sub={e.kind === "redirect" ? e.redirectUrl || "No URL yet" : plain(e.title)} />)}
        </div>
      </div>
    </div>
  );
}

function Node({ label, sub, tone }: { label: string; sub: string; tone: string }) {
  return (
    <div className="w-[250px] rounded-2xl border border-line bg-surface p-4">
      <span className={cn("inline-block rounded-lg px-2 py-1 text-[12px] text-white", tone)}>{label}</span>
      <p className="mt-3 line-clamp-2 text-[15px] leading-snug">{sub}</p>
    </div>
  );
}

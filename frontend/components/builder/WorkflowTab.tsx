"use client";

import { useState } from "react";
import { ArrowDown, ChevronDown, GitBranch, Plus, Trash2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { TYPE_BY_ID } from "@/lib/questionTypes";
import { OP_SYMBOL, allFields, plain } from "@/lib/logic";
import { uid } from "@/lib/id";
import { Toggle, cn, inputCls } from "@/components/ui/ui";

function Acc({ title, hint, children, open: o = false }: { title: string; hint: string; children: React.ReactNode; open?: boolean }) {
  const [open, setOpen] = useState(o);
  return (
    <section className="rounded-xl border border-line bg-white">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-left" aria-expanded={open}>
        <span><span className="block text-[15px] font-semibold">{title}</span><span className="block text-[12px] text-ink/55">{hint}</span></span>
        <ChevronDown size={18} className={cn("transition", open && "rotate-180")} />
      </button>
      {open && <div className="border-t border-line px-4 py-4">{children}</div>}
    </section>
  );
}

export function WorkflowTab({ form, update, openLogic }: { form: Form; update: (fn: (f: Form) => void) => void; openLogic: (pageId: string) => void }) {
  const [hid, setHid] = useState("");
  const [vname, setVname] = useState("");
  const [vkind, setVkind] = useState<"number" | "text">("number");
  const choiceFields = allFields(form).filter((f) => f.choices && f.type !== "ranking");
  const target = (id?: string) => {
    const e = form.endings.findIndex((x) => x.id === id);
    if (e >= 0) return `Ending ${e + 1}: ${plain(form.endings[e].title).slice(0, 36)}`;
    const p = form.pages.find((x) => x.id === id);
    return p ? `“${plain(p.fields[0].title).slice(0, 40)}”` : "?";
  };
  const describe = (pageId: string) => {
    const l = form.logic.find((x) => x.pageId === pageId);
    return (l?.rules ?? []).map((r) => {
      const j = r.actions.find((a) => a.type === "jump");
      const conds = r.conditions.map((c) => {
        const f = c.ref.startsWith("field:") ? allFields(form).find((x) => x.id === c.ref.slice(6)) : undefined;
        const val = f?.choices?.find((ch) => ch.id === c.value)?.label ?? c.value;
        return `${f ? f.title.slice(0, 26) : c.ref.split(":")[1]} ${OP_SYMBOL[c.op]} ${val}`.trim();
      }).join(r.match === "all" ? " AND " : " OR ");
      const other = r.actions.filter((a) => a.type !== "jump").map((a) => `${a.type} ${a.value} ${a.variable}`).join(", ");
      return { id: r.id, text: `If ${conds}`, jump: j ? target(j.target) : undefined, other };
    });
  };

  return (
    <div className="grid h-full min-h-0 gap-6 overflow-y-auto p-6 lg:grid-cols-[1fr_380px]">
      <div className="mx-auto w-full max-w-2xl">
        <h2 className="mb-1 text-[20px] font-semibold">Logic overview</h2>
        <p className="mb-5 text-[14px] text-ink/60">Every question and where respondents go next. Click “Add logic” on a question to set rules.</p>
        {form.welcome.enabled && <Node label="Welcome screen" sub={form.welcome.title} color="#262026" />}
        {form.pages.map((p, i) => {
          const rules = describe(p.id);
          const otherwise = form.logic.find((l) => l.pageId === p.id)?.otherwise;
          return (
            <div key={p.id}>
              <Arrow />
              <div className="rounded-xl border border-line bg-white p-4">
                {p.fields.map((f) => {
                  const m = TYPE_BY_ID[f.type];
                  return (
                    <div key={f.id} className="flex items-center gap-3 py-1">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white" style={{ background: m.color }}><m.icon size={15} /></span>
                      <span className="min-w-0 flex-1 truncate text-[14px] font-medium"><span className="mr-1.5 text-ink/40">{i + 1}</span>{plain(f.title)}</span>
                    </div>
                  );
                })}
                {rules.map((r) => (
                  <div key={r.id} className="mt-2 rounded-lg bg-lilac px-3 py-2 text-[13px]">
                    <span className="text-ink/70">{r.text}</span>
                    {r.other && <span className="block text-ink/55">→ {r.other}</span>}
                    {r.jump && <span className="mt-0.5 flex items-center gap-1 font-medium text-plum-600"><GitBranch size={13} /> jump to {r.jump}</span>}
                  </div>
                ))}
                {otherwise && <p className="mt-2 text-[13px] text-ink/60">Otherwise → {target(otherwise)}</p>}
                <button onClick={() => openLogic(p.id)} className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-plum-600"><Plus size={13} /> {rules.length ? "Edit logic" : "Add logic"}</button>
              </div>
            </div>
          );
        })}
        {form.endings.map((e, i) => (<div key={e.id}><Arrow /><Node label={`Ending ${i + 1}${e.kind === "redirect" ? " · redirect" : ""}`} sub={e.kind === "redirect" ? e.redirectUrl || "No URL yet" : plain(e.title)} color="#059669" /></div>))}
      </div>

      <div className="space-y-4">
        <Acc title="Scoring" hint="Give choices points and show the total" open={form.scoring}>
          <Toggle label="Enable scoring" hint="The total is available as {{var:score}} and in logic" checked={form.scoring} onChange={(v) => update((f) => { f.scoring = v; })} />
          {form.scoring && (
            <div className="mt-4 space-y-4">
              {choiceFields.length === 0 && <p className="text-[13px] text-ink/50">Add a choice question to assign points.</p>}
              {choiceFields.map((f) => (
                <div key={f.id}>
                  <p className="mb-1 text-[13px] font-medium">{f.title.slice(0, 50)}</p>
                  {f.choices!.map((c) => (
                    <label key={c.id} className="flex items-center justify-between gap-3 py-0.5 text-[13px]">
                      <span className="truncate">{c.label}</span>
                      <input type="number" aria-label={`Points for ${c.label}`} className={cn(inputCls, "w-20 py-1")} value={c.points ?? 0}
                        onChange={(e) => update((fm) => { for (const p of fm.pages) { const ff = p.fields.find((x) => x.id === f.id); const cc = ff?.choices?.find((x) => x.id === c.id); if (cc) cc.points = Number(e.target.value); } })} />
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}
        </Acc>

        <Acc title="Variables" hint="Custom values you can set and compare in logic" open={form.variables.length > 0}>
          <ul className="space-y-2">
            {form.variables.map((v) => (
              <li key={v.id} className="flex items-center gap-2 text-[13px]">
                <code className="rounded bg-lilac px-1.5 py-0.5">{`{{var:${v.name}}}`}</code>
                <span className="text-ink/50">{v.kind}</span>
                <input aria-label={`Initial value of ${v.name}`} className={cn(inputCls, "ml-auto w-20 py-1")} value={String(v.initial)} onChange={(e) => update((f) => { const x = f.variables.find((y) => y.id === v.id)!; x.initial = v.kind === "number" ? Number(e.target.value) || 0 : e.target.value; })} />
                <button aria-label={`Delete ${v.name}`} onClick={() => update((f) => { f.variables = f.variables.filter((y) => y.id !== v.id); })} className="text-ink/40 hover:text-red-600"><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <input className={inputCls} placeholder="variable_name" value={vname} onChange={(e) => setVname(e.target.value.replace(/[^\w]/g, "_"))} aria-label="New variable name" />
            <select className={cn(inputCls, "w-auto")} value={vkind} onChange={(e) => setVkind(e.target.value as "number" | "text")} aria-label="Variable type"><option value="number">number</option><option value="text">text</option></select>
            <button disabled={!vname || form.variables.some((v) => v.name === vname) || vname === "score"} onClick={() => { update((f) => { f.variables.push({ id: uid("v"), name: vname, kind: vkind, initial: vkind === "number" ? 0 : "" }); }); setVname(""); }} className="rounded-lg bg-plum-600 px-3 text-white disabled:opacity-40" aria-label="Add variable"><Plus size={16} /></button>
          </div>
        </Acc>

        <Acc title="URL parameters" hint="Capture values from the link (e.g. ?source=newsletter)" open={form.hiddenFields.length > 0}>
          <ul className="space-y-2">
            {form.hiddenFields.map((h) => (
              <li key={h} className="flex items-center justify-between text-[13px]"><code className="rounded bg-lilac px-1.5 py-0.5">{`{{hidden:${h}}}`}</code>
                <button aria-label={`Delete ${h}`} onClick={() => update((f) => { f.hiddenFields = f.hiddenFields.filter((x) => x !== h); })} className="text-ink/40 hover:text-red-600"><Trash2 size={14} /></button></li>
            ))}
          </ul>
          <div className="mt-3 flex gap-2">
            <input className={inputCls} placeholder="parameter_name" value={hid} onChange={(e) => setHid(e.target.value.replace(/[^\w]/g, "_"))} aria-label="New URL parameter" />
            <button disabled={!hid || form.hiddenFields.includes(hid)} onClick={() => { update((f) => { f.hiddenFields.push(hid); }); setHid(""); }} className="rounded-lg bg-plum-600 px-3 text-white disabled:opacity-40" aria-label="Add URL parameter"><Plus size={16} /></button>
          </div>
          {form.hiddenFields.length > 0 && <p className="mt-3 break-all text-[12px] text-ink/50">Example: …/f/{form.share.slug}?{form.hiddenFields.map((h) => `${h}=value`).join("&")}</p>}
        </Acc>
      </div>
    </div>
  );
}

function Node({ label, sub, color }: { label: string; sub: string; color: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
      <span className="h-8 w-1.5 rounded" style={{ background: color }} />
      <div className="min-w-0"><p className="text-[12px] font-semibold uppercase tracking-wide text-ink/45">{label}</p><p className="truncate text-[14px] font-medium">{sub}</p></div>
    </div>
  );
}
const Arrow = () => <div className="flex justify-center py-1 text-ink/30"><ArrowDown size={16} /></div>;

"use client";

import { Plus, Trash2 } from "lucide-react";
import type { Action, Condition, Field, Form, Rule } from "@/lib/types";
import { allFields, OPS_BY_TYPE, plain } from "@/lib/logic";
import { uid } from "@/lib/id";
import { Button, Modal, cn, inputCls } from "@/components/ui/ui";

export function LogicEditor({ form, pageId, onClose, update }: { form: Form; pageId: string | null; onClose: () => void; update: (fn: (f: Form) => void) => void }) {
  if (!pageId) return null;
  const pageIdx = form.pages.findIndex((p) => p.id === pageId);
  const page = form.pages[pageIdx];
  if (!page) return null;
  const logic = form.logic.find((l) => l.pageId === pageId);
  const rules = logic?.rules ?? [];
  const fields = form.pages.slice(0, pageIdx + 1).flatMap((p) => p.fields).filter((f) => f.type !== "statement");
  const targets = [
    ...form.pages.slice(pageIdx + 1).map((p) => ({ id: p.id, label: `Question: ${plain(p.fields[0]?.title ?? "").slice(0, 50)}` })),
    ...form.endings.map((e, i) => ({ id: e.id, label: `Ending ${i + 1}: ${plain(e.title).slice(0, 40)}` })),
  ];
  const varNames = [...(form.scoring ? ["score"] : []), ...form.variables.map((v) => v.name)];

  const mut = (fn: (l: { rules: Rule[]; otherwise?: string }) => void) =>
    update((f) => {
      let l = f.logic.find((x) => x.pageId === pageId);
      if (!l) f.logic.push((l = { pageId, rules: [] }));
      fn(l);
      if (!l.rules.length && !l.otherwise) f.logic = f.logic.filter((x) => x.pageId !== pageId);
    });

  const newRule = (): Rule => ({
    id: uid("r"), match: "all",
    conditions: [{ id: uid("k"), ref: `field:${fields[fields.length - 1]?.id}`, op: "is", value: "" }],
    actions: [{ id: uid("a"), type: "jump", target: targets[0]?.id }],
  });

  const fieldOf = (c: Condition): Field | undefined => (c.ref.startsWith("field:") ? allFields(form).find((f) => f.id === c.ref.slice(6)) : undefined);

  return (
    <Modal open onClose={onClose} width="max-w-3xl" title={`Logic: ${page.fields[0]?.title.slice(0, 50) ?? "page"}`}
      footer={<Button onClick={onClose}>Done</Button>}>
      <p className="mb-4 text-[14px] text-ink/60">
        Rules run after the respondent answers this page. The first rule that jumps wins. Points and variables update along the way.
      </p>
      <div className="space-y-4">
        {rules.map((r, ri) => (
          <div key={r.id} className="rounded-xl border border-line bg-paper p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[12px] font-semibold uppercase tracking-wide text-ink/50">Rule {ri + 1}</span>
              <button aria-label="Delete rule" onClick={() => mut((l) => { l.rules = l.rules.filter((x) => x.id !== r.id); })} className="text-ink/45 hover:text-red-600"><Trash2 size={15} /></button>
            </div>
            <div className="space-y-2">
              {r.conditions.map((c, ci) => {
                const f = fieldOf(c);
                const ops = c.ref.startsWith("field:") ? OPS_BY_TYPE(f) : OPS_BY_TYPE({ type: "number" } as Field);
                const noVal = c.op === "answered" || c.op === "not_answered";
                const choiceList = f?.choices && ["multiple_choice", "picture_choice", "dropdown", "yes_no"].includes(f.type) ? f.choices : undefined;
                const setC = (p: Partial<Condition>) => mut((l) => { Object.assign(l.rules[ri].conditions[ci], p); });
                return (
                  <div key={c.id} className="flex flex-wrap items-center gap-2">
                    <span className="w-10 text-[13px] text-ink/55">{ci === 0 ? "If" : r.match === "all" ? "and" : "or"}</span>
                    <select className={cn(inputCls, "w-auto min-w-[160px] flex-1")} value={c.ref} aria-label="Condition source"
                      onChange={(e) => setC({ ref: e.target.value, value: "", op: "is" })}>
                      <optgroup label="Questions">{fields.map((x) => <option key={x.id} value={`field:${x.id}`}>{plain(x.title).slice(0, 48)}</option>)}</optgroup>
                      {varNames.length > 0 && <optgroup label="Variables">{varNames.map((v) => <option key={v} value={`var:${v}`}>{v}</option>)}</optgroup>}
                      {form.hiddenFields.length > 0 && <optgroup label="URL parameters">{form.hiddenFields.map((h) => <option key={h} value={`hidden:${h}`}>{h}</option>)}</optgroup>}
                    </select>
                    <select className={cn(inputCls, "w-auto")} value={c.op} aria-label="Operator" onChange={(e) => setC({ op: e.target.value as Condition["op"] })}>
                      {ops.map((o) => <option key={o.op} value={o.op}>{o.label}</option>)}
                    </select>
                    {!noVal && (choiceList ? (
                      <select className={cn(inputCls, "w-auto min-w-[120px]")} value={c.value} aria-label="Value" onChange={(e) => setC({ value: e.target.value })}>
                        <option value="">Select…</option>
                        {choiceList.map((ch) => <option key={ch.id} value={ch.id}>{ch.label}</option>)}
                      </select>
                    ) : (
                      <input className={cn(inputCls, "w-auto min-w-[100px] flex-1")} value={c.value} placeholder="Value" aria-label="Value" onChange={(e) => setC({ value: e.target.value })} />
                    ))}
                    {r.conditions.length > 1 && (
                      <button aria-label="Remove condition" onClick={() => mut((l) => { l.rules[ri].conditions.splice(ci, 1); })} className="text-ink/40 hover:text-red-600"><Trash2 size={14} /></button>
                    )}
                  </div>
                );
              })}
              <div className="flex items-center gap-3 pl-12">
                <button onClick={() => mut((l) => { l.rules[ri].conditions.push({ id: uid("k"), ref: `field:${fields[fields.length - 1]?.id}`, op: "is", value: "" }); })} className="text-[13px] text-plum-600">+ Add condition</button>
                {r.conditions.length > 1 && (
                  <select aria-label="Match mode" value={r.match} onChange={(e) => mut((l) => { l.rules[ri].match = e.target.value as Rule["match"]; })} className="rounded border border-line bg-surface px-2 py-0.5 text-[12px]">
                    <option value="all">match ALL</option><option value="any">match ANY</option>
                  </select>
                )}
              </div>
            </div>
            <div className="mt-4 space-y-2 border-t border-line pt-3">
              {r.actions.map((a, ai) => {
                const setA = (p: Partial<Action>) => mut((l) => { Object.assign(l.rules[ri].actions[ai], p); });
                return (
                  <div key={a.id} className="flex flex-wrap items-center gap-2">
                    <span className="w-10 text-[13px] text-ink/55">{ai === 0 ? "Then" : "and"}</span>
                    <select className={cn(inputCls, "w-auto")} value={a.type} aria-label="Action" onChange={(e) => setA({ type: e.target.value as Action["type"] })}>
                      <option value="jump">Jump to</option>
                      {varNames.length > 0 && <><option value="add">Add to variable</option><option value="subtract">Subtract from variable</option><option value="set">Set variable</option></>}
                    </select>
                    {a.type === "jump" ? (
                      <select className={cn(inputCls, "w-auto min-w-[200px] flex-1")} value={a.target ?? ""} aria-label="Jump target" onChange={(e) => setA({ target: e.target.value })}>
                        {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                      </select>
                    ) : (
                      <>
                        <select className={cn(inputCls, "w-auto")} value={a.variable ?? ""} aria-label="Variable" onChange={(e) => setA({ variable: e.target.value })}>
                          <option value="">Select variable</option>{varNames.map((v) => <option key={v}>{v}</option>)}
                        </select>
                        <input type="number" className={cn(inputCls, "w-24")} value={a.value ?? 0} aria-label="Amount" onChange={(e) => setA({ value: Number(e.target.value) })} />
                      </>
                    )}
                    {r.actions.length > 1 && <button aria-label="Remove action" onClick={() => mut((l) => { l.rules[ri].actions.splice(ai, 1); })} className="text-ink/40 hover:text-red-600"><Trash2 size={14} /></button>}
                  </div>
                );
              })}
              <button onClick={() => mut((l) => { l.rules[ri].actions.push({ id: uid("a"), type: varNames.length ? "add" : "jump", target: targets[0]?.id, variable: varNames[0], value: 1 }); })} className="ml-12 text-[13px] text-plum-600">+ Add action</button>
            </div>
          </div>
        ))}

        <Button variant="secondary" disabled={!fields.length || !targets.length} onClick={() => mut((l) => { l.rules.push(newRule()); })}><Plus size={15} /> Add rule</Button>

        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-lilac px-4 py-3">
          <span className="text-[14px] font-medium">Otherwise, jump to</span>
          <select className={cn(inputCls, "w-auto min-w-[220px] flex-1")} aria-label="Otherwise" value={logic?.otherwise ?? ""} onChange={(e) => mut((l) => { l.otherwise = e.target.value || undefined; })}>
            <option value="">Next question (default)</option>
            {targets.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
      </div>
    </Modal>
  );
}

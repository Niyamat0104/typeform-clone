"use client";

import { useState } from "react";
import { Plus, Trash2, Workflow } from "lucide-react";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { allFields, plain } from "@/lib/logic";
import { uid } from "@/lib/id";
import { Button, Empty, Label, Modal, Toggle, inputCls } from "@/components/ui/ui";
import type { Automation } from "@/lib/types";

const ACTIONS: { id: Automation["action"]; label: string; ph: string }[] = [
  { id: "tag", label: "Tag the contact", ph: "e.g. hot-lead" },
  { id: "email", label: "Send an email (simulated)", ph: "you@company.com" },
  { id: "slack", label: "Post to Slack (simulated)", ph: "#leads" },
  { id: "webhook", label: "Call a webhook", ph: "https://example.com/hook" },
];

export default function Automations() {
  const { automations, forms, addAutomation, updateAutomation, deleteAutomation } = useStore();
  useLive();
  const [open, setOpen] = useState(false);
  const blank = (): Automation => ({ id: uid("au"), name: "", enabled: true, formId: forms[0]?.id ?? "", action: "tag", actionValue: "", runs: [] });
  const [draft, setDraft] = useState<Automation>(blank());
  const form = forms.find((f) => f.id === draft.formId);
  const choiceFields = form ? allFields(form).filter((f) => f.choices) : [];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-[28px] font-bold">Automations</h1><p className="text-[14px] text-ink/55">Follow up automatically when someone submits a form.</p></div>
        <Button disabled={!forms.length} onClick={() => { setDraft(blank()); setOpen(true); }}><Plus size={16} /> New automation</Button>
      </div>
      <div className="mt-6 space-y-3">
        {automations.length === 0 ? (
          <Empty icon={<Workflow size={34} />} title="No automations yet">Create a rule like “When someone submits Lead form, tag them hot-lead”.</Empty>
        ) : automations.map((a) => {
          const f = forms.find((x) => x.id === a.formId);
          const act = ACTIONS.find((x) => x.id === a.action);
          return (
            <div key={a.id} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0"><h3 className="font-semibold">{a.name}</h3>
                  <p className="mt-1 text-[14px] text-ink/65">When <b>{f?.title ?? "(deleted form)"}</b> is submitted{a.conditionRef && f ? <> and <b>{allFields(f).find((x) => `field:${x.id}` === a.conditionRef)?.title && plain(allFields(f).find((x) => `field:${x.id}` === a.conditionRef)!.title).slice(0, 30)}</b> is “{a.conditionValue}”</> : null} → {act?.label.toLowerCase()} <b>{a.actionValue}</b></p></div>
                <div className="flex items-center gap-3"><Toggle checked={a.enabled} onChange={(v) => updateAutomation(a.id, { enabled: v })} label={<span className="sr-only">Enabled</span>} />
                  <button aria-label={`Delete ${a.name}`} onClick={() => deleteAutomation(a.id)} className="text-ink/40 hover:text-red-600"><Trash2 size={16} /></button></div>
              </div>
              {a.runs.length > 0 && <ul className="mt-3 space-y-1 border-t border-line pt-3 text-[12px] text-ink/55">{a.runs.slice(0, 3).map((r, i) => <li key={i}>{new Date(r.at).toLocaleString()} · {r.note}</li>)}</ul>}
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New automation" width="max-w-lg"
        footer={<><Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!draft.name.trim() || !draft.actionValue.trim() || !draft.formId} onClick={() => { addAutomation({ ...draft, name: draft.name.trim() }); setOpen(false); }}>Create</Button></>}>
        <div className="space-y-4">
          <div><Label>Name</Label><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Tag hot leads" /></div>
          <div><Label>Trigger: form submitted</Label>
            <select className={inputCls} value={draft.formId} onChange={(e) => setDraft({ ...draft, formId: e.target.value, conditionRef: undefined, conditionValue: undefined })}>{forms.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}</select></div>
          {choiceFields.length > 0 && (
            <div><Label>Only when (optional)</Label>
              <div className="flex gap-2">
                <select aria-label="Condition question" className={inputCls} value={draft.conditionRef ?? ""} onChange={(e) => setDraft({ ...draft, conditionRef: e.target.value || undefined, conditionValue: undefined })}>
                  <option value="">Always</option>{choiceFields.map((f) => <option key={f.id} value={`field:${f.id}`}>{plain(f.title).slice(0, 40)}</option>)}</select>
                {draft.conditionRef && <select aria-label="Condition answer" className={inputCls} value={draft.conditionValue ?? ""} onChange={(e) => setDraft({ ...draft, conditionValue: e.target.value })}>
                  <option value="">is…</option>{choiceFields.find((f) => `field:${f.id}` === draft.conditionRef)?.choices?.map((c) => <option key={c.id}>{c.label}</option>)}</select>}
              </div></div>
          )}
          <div><Label>Action</Label>
            <select className={inputCls} value={draft.action} onChange={(e) => setDraft({ ...draft, action: e.target.value as Automation["action"] })}>{ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>
            <input className={`${inputCls} mt-2`} aria-label="Action value" value={draft.actionValue} onChange={(e) => setDraft({ ...draft, actionValue: e.target.value })} placeholder={ACTIONS.find((a) => a.id === draft.action)?.ph} /></div>
        </div>
      </Modal>
    </div>
  );
}

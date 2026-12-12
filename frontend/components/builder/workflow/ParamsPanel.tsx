"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { inputCls } from "@/components/ui/ui";

interface Props { form: Form; update: (fn: (f: Form) => void) => void }

/** URL parameters captured from the link (e.g. ?source=newsletter). */
export function ParamsPanel({ form, update }: Props) {
  const [hid, setHid] = useState("");
  return (
    <div>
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
            </div>
  );
}

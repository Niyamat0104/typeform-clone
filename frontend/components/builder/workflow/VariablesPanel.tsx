"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { uid } from "@/lib/id";
import { Toggle, cn, inputCls } from "@/components/ui/ui";

interface Props { form: Form; update: (fn: (f: Form) => void) => void }

/** Custom values you can set and compare in logic. */
export function VariablesPanel({ form, update }: Props) {
  const [vname, setVname] = useState("");
  const [vkind, setVkind] = useState<"number" | "text">("number");
  return (
    <div>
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
            </div>
  );
}

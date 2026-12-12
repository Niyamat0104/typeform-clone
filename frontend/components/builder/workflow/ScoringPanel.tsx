"use client";

import type { Form } from "@/lib/types";
import { allFields } from "@/lib/logic";
import { Toggle, cn, inputCls } from "@/components/ui/ui";

interface Props { form: Form; update: (fn: (f: Form) => void) => void }

/** Give choices points; the total is available as {{var:score}} and in logic. */
export function ScoringPanel({ form, update }: Props) {
  const choiceFields = allFields(form).filter((f) => f.choices && f.type !== "ranking");
  return (
    <div>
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
            </div>
  );
}

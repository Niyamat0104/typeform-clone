"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useForm } from "@/lib/useForm";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { Button, Empty, cn, copyText } from "@/components/ui/ui";
import { Performance } from "@/components/results/Performance";
import { Summary } from "@/components/results/Summary";
import { Responses } from "@/components/results/Responses";
import { Insights } from "@/components/results/Insights";

const TABS = [["performance", "Form performance"], ["summary", "Response summary"], ["responses", "Responses"], ["insights", "Smart Insights"]] as const;

export function ResultsTab({ id }: { id: string }) {
  const { form, update } = useForm(id);
  useLive();
  const all = useStore((s) => s.responses);
  const addDemo = useStore((s) => s.addDemoResponses);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("performance");
  const [copied, setCopied] = useState(false);
  const rs = useMemo(() => all.filter((r) => r.formId === id), [all, id]);
  if (!form) return null;
  const report = typeof window !== "undefined" ? `${location.origin}/report/${form.share.slug}` : "";

  return (
    <div className="h-full overflow-y-auto bg-paper">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-xl bg-surface p-1 ring-1 ring-line" role="tablist">
            {TABS.map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-lg px-4 py-2 text-[14px]", tab === k ? "bg-plum-600 font-medium text-white" : "text-ink/65 hover:bg-lilac")}>{l}</button>
            ))}
          </div>
          {tab === "summary" && (
            <div className="flex items-center gap-2">
              {form.settings.reportShared ? (
                <>
                  <Button size="sm" variant="secondary" onClick={() => { copyText(report); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy report link"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => update((f) => { f.settings.reportShared = false; })}>Stop sharing</Button>
                </>
              ) : <Button size="sm" onClick={() => update((f) => { f.settings.reportShared = true; })}><Share2 size={14} /> Share report</Button>}
            </div>
          )}
        </div>

        {rs.length === 0 && (
          <div className="mt-6">
            <Empty title="No responses yet">
              Open your live form and submit it, or generate clearly-labelled sample data to explore the Results views.
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <a href={`/f/${form.share.slug}`} target="_blank" rel="noreferrer" className="rounded-lg bg-plum-600 px-4 py-2.5 text-[14px] font-medium text-white">Open live form</a>
                <Button variant="secondary" onClick={() => addDemo(id, 24)}>Generate 24 sample responses</Button>
              </div>
            </Empty>
          </div>
        )}

        <div className="mt-6">
          {tab === "performance" && rs.length > 0 && <Performance form={form} rs={rs} />}
          {tab === "summary" && rs.length > 0 && <Summary form={form} rs={rs} />}
          {tab === "responses" && rs.length > 0 && <Responses form={form} rs={rs} />}
          {tab === "insights" && <Insights form={form} rs={rs} />}
        </div>
      </div>
    </div>
  );
}

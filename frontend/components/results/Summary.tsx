"use client";

import { useState } from "react";
import type { Form, FormResponse } from "@/lib/types";
import { allFields, answerText, plain } from "@/lib/logic";
import { fieldSummary } from "@/lib/stats";
import { TYPE_BY_ID } from "@/lib/questionTypes";

export function Summary({ form, rs }: { form: Form; rs: FormResponse[] }) {
  const fields = allFields(form).filter((f) => f.type !== "statement");
  return (
    <div className="space-y-4">
      {fields.map((f, i) => <QuestionCard key={f.id} n={i + 1} form={form} f={f} rs={rs} />)}
    </div>
  );
}

function QuestionCard({ n, f, rs }: { n: number; form: Form; f: ReturnType<typeof allFields>[number]; rs: FormResponse[] }) {
  const sum = fieldSummary(f, rs);
  const meta = TYPE_BY_ID[f.type];
  const [all, setAll] = useState(false);
  const max = Math.max(1, ...sum.counts.map(([, c]) => c));
  const avg = sum.nums.length ? sum.nums.reduce((a, b) => a + b, 0) / sum.nums.length : 0;

  let body: React.ReactNode;
  if (sum.answered === 0) body = <p className="text-[14px] text-ink/45">No answers yet.</p>;
  else if (f.choices) {
    body = (
      <ul className="space-y-2.5">
        {sum.counts.map(([label, c]) => (
          <li key={label}>
            <div className="mb-1 flex justify-between text-[14px]"><span>{label}</span><span className="text-ink/55">{c} · {Math.round((c / sum.answered) * 100)}%</span></div>
            <div className="h-2.5 rounded-full bg-lilac"><div className="h-full rounded-full bg-plum-500" style={{ width: `${(c / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    );
  } else if (f.type === "nps") {
    const pro = sum.nums.filter((x) => x >= 9).length, det = sum.nums.filter((x) => x <= 6).length, pas = sum.nums.length - pro - det;
    const score = Math.round(((pro - det) / sum.nums.length) * 100);
    body = (
      <div>
        <p className="text-[34px] font-bold">{score}<span className="ml-2 text-[14px] font-normal text-ink/50">NPS</span></p>
        <div className="mt-3 flex h-3 overflow-hidden rounded-full">
          <div className="bg-red-400" style={{ width: `${(det / sum.nums.length) * 100}%` }} /><div className="bg-amber-300" style={{ width: `${(pas / sum.nums.length) * 100}%` }} /><div className="bg-emerald-500" style={{ width: `${(pro / sum.nums.length) * 100}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-ink/55">{det} detractors · {pas} passives · {pro} promoters</p>
      </div>
    );
  } else if (["rating", "opinion_scale", "number"].includes(f.type)) {
    const dist = new Map<number, number>(); sum.nums.forEach((x) => dist.set(x, (dist.get(x) ?? 0) + 1));
    const keys = [...dist.keys()].sort((a, b) => a - b); const dm = Math.max(...dist.values());
    body = (
      <div>
        <p className="text-[34px] font-bold">{avg.toFixed(1)}<span className="ml-2 text-[14px] font-normal text-ink/50">average</span></p>
        <div className="mt-3 flex h-20 items-end gap-1.5">{keys.map((k) => <div key={k} className="flex flex-1 flex-col items-center gap-1"><div className="w-full rounded-t bg-plum-500" style={{ height: `${(dist.get(k)! / dm) * 100}%` }} title={`${k}: ${dist.get(k)}`} /><span className="text-[11px] text-ink/45">{k}</span></div>)}</div>
      </div>
    );
  } else {
    const items = sum.vals.map((v) => answerText(f, v)).filter(Boolean);
    const show = all ? items : items.slice(0, 5);
    body = (
      <ul className="divide-y divide-line rounded-lg border border-line">
        {show.map((t, i) => <li key={i} className="truncate px-3 py-2 text-[14px]">{f.type === "signature" ? "✍️ Signed" : t}</li>)}
        {items.length > 5 && <li><button onClick={() => setAll((v) => !v)} className="w-full px-3 py-2 text-left text-[13px] font-medium text-plum-600">{all ? "Show less" : `Show all ${items.length}`}</button></li>}
      </ul>
    );
  }
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white" style={{ background: meta.color }}><meta.icon size={15} /></span>
          <div><h3 className="font-semibold leading-snug"><span className="mr-1.5 text-ink/40">{n}</span>{plain(f.title)}</h3><p className="text-[12px] text-ink/45">{meta.label}</p></div>
        </div>
        <div className="shrink-0 text-right text-[12px] text-ink/50"><b className="text-[15px] text-ink">{sum.answered}</b> answered<br />{sum.skipped} skipped</div>
      </div>
      {body}
    </section>
  );
}

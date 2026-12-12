"use client";

import { Sparkles } from "lucide-react";
import type { Form, FormResponse } from "@/lib/types";
import { allFields, answerText, plain } from "@/lib/logic";
import { fieldSummary, fmtDuration, formStats } from "@/lib/stats";

export function Insights({ form, rs }: { form: Form; rs: FormResponse[] }) {
  const s = formStats(form, rs);
  const out: string[] = [];
  if (!rs.length) out.push("No responses yet. Insights appear once people start answering.");
  else {
    out.push(`${s.submissions} of ${s.starts} people who started finished the form (${s.completion.toFixed(0)}%). The average completion time is ${fmtDuration(s.avg)}.`);
    const worst = [...s.funnel].sort((a, b) => b.dropPct - a.dropPct)[0];
    if (worst && worst.dropPct > 0) out.push(`The biggest drop-off (${worst.dropPct.toFixed(0)}%) happens at “${plain(worst.page.fields[0].title)}”. Consider simplifying it or making it optional.`);
    if (s.mobile > s.desktop) out.push(`Most respondents (${Math.round((s.mobile / s.starts) * 100)}%) are on mobile: check each question in the mobile preview.`);
    for (const f of allFields(form)) {
      const sum = fieldSummary(f, rs);
      if (!sum.answered) continue;
      if (f.choices) {
        const top = [...sum.counts].sort((a, b) => b[1] - a[1])[0];
        if (top && top[1]) out.push(`For “${plain(f.title)}”, the most common answer is “${top[0]}” (${Math.round((top[1] / sum.answered) * 100)}%).`);
      } else if (f.type === "nps") {
        const pro = sum.nums.filter((x) => x >= 9).length, det = sum.nums.filter((x) => x <= 6).length;
        out.push(`NPS is ${Math.round(((pro - det) / sum.nums.length) * 100)} (${pro} promoters, ${det} detractors).`);
      } else if (["rating", "opinion_scale"].includes(f.type) && sum.nums.length) {
        out.push(`“${plain(f.title)}” averages ${(sum.nums.reduce((a, b) => a + b, 0) / sum.nums.length).toFixed(1)} out of ${f.steps ?? 5}.`);
      } else if (f.type === "long_text") {
        const words = sum.vals.flatMap((v) => answerText(f, v).toLowerCase().match(/[a-z]{5,}/g) ?? []);
        const freq = new Map<string, number>(); words.forEach((w) => freq.set(w, (freq.get(w) ?? 0) + 1));
        const top = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w]) => w);
        if (top.length) out.push(`Common words in “${plain(f.title)}”: ${top.join(", ")}.`);
      }
    }
  }
  return (
    <div>
      <div className="mb-4 flex items-center gap-2 text-[14px] text-ink/60"><Sparkles size={16} className="text-plum-600" /> Generated locally from your responses with simple statistics, no external AI.</div>
      <ul className="space-y-3">{out.map((t, i) => <li key={i} className="rounded-2xl border border-line bg-surface px-5 py-4 text-[15px] leading-relaxed">{t}</li>)}</ul>
    </div>
  );
}

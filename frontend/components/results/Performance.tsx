"use client";

import type { Form, FormResponse } from "@/lib/types";
import { fmtDuration, formStats, perDay } from "@/lib/stats";
import { plain } from "@/lib/logic";

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <p className="text-[13px] text-ink/55">{label}</p>
      <p className="mt-1 text-[30px] font-bold leading-none">{value}</p>
      {sub && <p className="mt-2 text-[12px] text-ink/45">{sub}</p>}
    </div>
  );
}

export function Performance({ form, rs }: { form: Form; rs: FormResponse[] }) {
  const s = formStats(form, rs);
  const days = perDay(rs);
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Views" value={String(s.views)} />
        <Kpi label="Starts" value={String(s.starts)} sub={`${s.startRate.toFixed(0)}% of views`} />
        <Kpi label="Submissions" value={String(s.submissions)} />
        <Kpi label="Completion rate" value={`${s.completion.toFixed(0)}%`} sub={`${(100 - s.completion).toFixed(0)}% drop-off`} />
        <Kpi label="Avg. time to complete" value={fmtDuration(s.avg)} />
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h3 className="font-semibold">Submissions per day</h3>
        <p className="text-[13px] text-ink/50">Last 14 days</p>
        <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="Bar chart of submissions per day">
          {days.map((d) => (
            <div key={d.day} className="group flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] text-ink/50 opacity-0 group-hover:opacity-100">{d.count}</span>
              <div className="w-full rounded-t bg-plum-500" style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 4 : 2, opacity: d.count ? 1 : 0.2 }} title={`${d.day}: ${d.count}`} />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-ink/40"><span>{days[0].day}</span><span>{days[days.length - 1].day}</span></div>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <h3 className="font-semibold">Drop-off by question</h3>
        <p className="text-[13px] text-ink/50">See where people leave so you know what to tweak.</p>
        {s.starts === 0 ? <p className="mt-4 text-[14px] text-ink/50">No responses yet.</p> : (
          <table className="mt-4 w-full text-left text-[14px]">
            <thead className="text-[12px] uppercase tracking-wide text-ink/45"><tr><th className="pb-2 font-medium">Question</th><th className="pb-2 font-medium">Reached</th><th className="w-1/3 pb-2 font-medium">Funnel</th><th className="pb-2 text-right font-medium">Drop-off</th></tr></thead>
            <tbody>
              {s.funnel.map((row, i) => (
                <tr key={row.page.id} className="border-t border-line">
                  <td className="max-w-[260px] truncate py-2.5 pr-3"><span className="mr-2 text-ink/40">{i + 1}</span>{plain(row.page.fields[0].title)}</td>
                  <td className="py-2.5">{row.reached}</td>
                  <td className="py-2.5 pr-4"><div className="h-2.5 rounded-full bg-lilac"><div className="h-full rounded-full bg-plum-500" style={{ width: `${(row.reached / s.starts) * 100}%` }} /></div></td>
                  <td className={`py-2.5 text-right font-medium ${row.dropPct > 25 ? "text-red-600" : "text-ink/70"}`}>{row.dropPct.toFixed(0)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {[["Desktop", s.desktop], ["Mobile", s.mobile]].map(([l, n]) => (
          <div key={l as string} className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex justify-between text-[14px]"><span>{l}</span><span className="text-ink/55">{n as number} · {s.starts ? Math.round(((n as number) / s.starts) * 100) : 0}%</span></div>
            <div className="mt-2 h-2.5 rounded-full bg-lilac"><div className="h-full rounded-full bg-plum-600" style={{ width: `${s.starts ? ((n as number) / s.starts) * 100 : 0}%` }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

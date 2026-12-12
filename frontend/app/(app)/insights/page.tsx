"use client";

import Link from "next/link";
import { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useLive } from "@/lib/useSession";
import { formStats, fmtDuration } from "@/lib/stats";
import { Chip, Empty } from "@/components/ui/ui";

/** Cross-form overview: how every form is performing at a glance. */
export default function Insights() {
  const { forms, responses } = useStore();
  useLive();
  const rows = useMemo(() => forms.map((f) => ({ form: f, s: formStats(f, responses.filter((r) => r.formId === f.id)) })), [forms, responses]);
  const total = rows.reduce((a, r) => ({ views: a.views + r.s.views, starts: a.starts + r.s.starts, subs: a.subs + r.s.submissions }), { views: 0, starts: 0, subs: 0 });
  const completion = total.starts ? (total.subs / total.starts) * 100 : 0;

  return (
    <div className="mx-auto max-w-[1400px] rounded-2xl border border-line bg-surface p-5 md:p-6">
      <h1 className="text-[26px] font-bold">Insights</h1>
      <p className="text-[14px] text-ink/55">Performance across all your forms.</p>
      {rows.length === 0 ? (
        <div className="mt-6"><Empty icon={<BarChart3 size={34} />} title="No data yet">Create and publish a form to see how it performs.</Empty></div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[["Forms", forms.length], ["Views", total.views], ["Submissions", total.subs], ["Completion rate", `${completion.toFixed(0)}%`]].map(([l, v]) => (
              <div key={l} className="rounded-2xl border border-line p-5"><p className="text-[13px] text-ink/55">{l}</p><p className="mt-1 text-[28px] font-bold">{v}</p></div>
            ))}
          </div>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
            <table className="w-full min-w-[640px] text-left text-[14px]">
              <thead className="bg-lilac/60 text-[11px] uppercase tracking-wide text-ink/50"><tr>{["Form", "Status", "Views", "Starts", "Submissions", "Completion", "Avg. time"].map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(({ form, s }) => (
                  <tr key={form.id} className="border-t border-line">
                    <td className="px-4 py-3 font-medium"><Link className="hover:underline" href={`/forms/${form.id}/${form.status === "published" ? "results" : "create"}`}>{form.title}</Link></td>
                    <td className="px-4 py-3"><Chip tone={form.status === "published" ? "green" : "gray"}>{form.status === "published" ? "Published" : "Draft"}</Chip></td>
                    <td className="px-4 py-3">{s.views}</td><td className="px-4 py-3">{s.starts}</td><td className="px-4 py-3">{s.submissions}</td>
                    <td className="px-4 py-3">{s.completion.toFixed(0)}%</td><td className="px-4 py-3">{s.avg ? fmtDuration(s.avg) : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

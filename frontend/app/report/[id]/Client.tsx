"use client";

import { useParams } from "next/navigation";
import { useMemo } from "react";
import { useStore, useHydrated } from "@/lib/store";
import { Summary } from "@/components/results/Summary";
import { formStats } from "@/lib/stats";
import { Logo } from "@/components/landing/Logo";

export default function ReportClient() {
  const { id } = useParams<{ id: string }>();
  const hydrated = useHydrated();
  const form = useStore((s) => s.forms.find((f) => f.id === id || f.share.slug === id));
  const all = useStore((s) => s.responses);
  const rs = useMemo(() => all.filter((r) => r.formId === form?.id), [all, form?.id]);
  if (!hydrated) return <div className="min-h-screen bg-paper" />;
  if (!form || !form.settings.reportShared)
    return <div className="flex min-h-screen items-center justify-center bg-paper px-6 text-center"><div><h1 className="text-2xl font-semibold">Report unavailable</h1><p className="mt-2 text-ink/60">This report isn&apos;t shared, or it doesn&apos;t exist in this browser.</p></div></div>;
  const s = formStats(form, rs);
  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-night px-6 py-4 text-white"><Logo className="scale-90" /></header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-[13px] uppercase tracking-wide text-ink/45">Shared report</p>
        <h1 className="mt-1 text-[30px] font-bold">{form.title}</h1>
        <p className="mt-2 text-ink/60">{s.submissions} submissions · {s.completion.toFixed(0)}% completion rate</p>
        <div className="mt-8"><Summary form={form} rs={rs} /></div>
      </main>
    </div>
  );
}

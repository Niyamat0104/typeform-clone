"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { publicApi } from "@/lib/publicApi";
import type { Form, FormResponse } from "@/lib/types";
import { Summary } from "@/components/results/Summary";
import { formStats } from "@/lib/stats";
import { Logo } from "@/components/landing/Logo";

type Loaded = { key: string; data?: { form: Form; responses: FormResponse[] } };

export default function ReportClient() {
  const { id } = useParams<{ id: string }>();
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let alive = true;
    publicApi.report(id).then(
      (data) => { if (alive) setLoaded({ key: id, data }); },
      () => { if (alive) setLoaded({ key: id }); },
    );
    return () => { alive = false; };
  }, [id]);

  if (loaded?.key !== id) return <div className="min-h-screen bg-paper" />;
  const data = loaded.data;
  if (!data)
    return <div className="flex min-h-screen items-center justify-center bg-paper px-6 text-center"><div><h1 className="text-2xl font-semibold">Report unavailable</h1><p className="mt-2 text-ink/60">This report isn&apos;t shared, or it doesn&apos;t exist.</p></div></div>;
  const { form, responses: rs } = data;
  const s = formStats(form, rs);
  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-night px-6 py-4 text-white"><Link href="/" aria-label="Formora home"><Logo className="scale-90" /></Link></header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p className="text-[13px] uppercase tracking-wide text-ink/45">Shared report</p>
        <h1 className="mt-1 text-[30px] font-bold">{form.title}</h1>
        <p className="mt-2 text-ink/60">{s.submissions} submissions · {s.completion.toFixed(0)}% completion rate</p>
        <div className="mt-8"><Summary form={form} rs={rs} /></div>
      </main>
    </div>
  );
}

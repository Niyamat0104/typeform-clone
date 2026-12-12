"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { publicApi } from "@/lib/publicApi";
import type { Form } from "@/lib/types";
import { FormRunner } from "@/components/respond/FormRunner";

type Loaded = { key: string; form?: Form };

export default function PublicFormClient() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const preview = sp.get("preview") === "1";
  const embed = sp.get("embed") === "1";
  // previewing needs the owner's session (it may show an unpublished draft); respondents never log in
  const status = useBoot(preview);
  const draft = useStore((s) => s.forms.find((f) => f.id === id || f.share.slug === id));
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const counted = useRef(false);

  const hidden = useMemo(() => {
    const h: Record<string, string> = {};
    sp.forEach((v, k) => { if (!["preview", "embed"].includes(k)) h[k] = v; });
    return h;
  }, [sp]);

  useEffect(() => {
    let alive = true;
    publicApi.form(id).then(
      (form) => { if (alive) setLoaded({ key: id, form }); },
      () => { if (alive) setLoaded({ key: id }); },
    );
    return () => { alive = false; };
  }, [id]);

  const pub = loaded?.key === id ? loaded.form : undefined;
  const form = preview ? (draft ?? pub) : pub;
  const settled = loaded?.key === id;

  useEffect(() => {
    if (pub && !preview && !counted.current) {
      counted.current = true;
      void publicApi.view(id).catch(() => {});
    }
  }, [pub, preview, id]);

  if (!settled || (preview && status === "booting")) return <div className="h-screen bg-paper" />;
  if (!form)
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 bg-paper px-6 text-center">
        <h1 className="text-2xl font-semibold">Form not found</h1>
        <p className="max-w-md text-ink/60">This link may be wrong, or the form hasn&apos;t been published yet.</p>
      </div>
    );
  return (
    <div className="h-screen">
      <FormRunner key={form.id + (preview ? "p" : "l")} form={form} mode={preview ? "preview" : "live"} hidden={hidden} embed={embed} />
    </div>
  );
}

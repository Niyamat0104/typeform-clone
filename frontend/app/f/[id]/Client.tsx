"use client";

import { useEffect, useMemo, useRef } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useStore, useHydrated } from "@/lib/store";
import { FormRunner } from "@/components/respond/FormRunner";

export default function PublicFormClient() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const hydrated = useHydrated();
  const form = useStore((s) => s.forms.find((f) => f.id === id || f.share.slug === id));
  const addView = useStore((s) => s.addView);
  const counted = useRef(false);
  const preview = sp.get("preview") === "1";
  const embed = sp.get("embed") === "1";

  const hidden = useMemo(() => {
    const h: Record<string, string> = {};
    sp.forEach((v, k) => { if (!["preview", "embed"].includes(k)) h[k] = v; });
    return h;
  }, [sp]);

  useEffect(() => {
    if (hydrated && form && !counted.current && !preview) {
      counted.current = true;
      addView(form.id);
    }
  }, [hydrated, form, preview, addView]);

  if (!hydrated) return <div className="h-screen bg-paper" />;
  if (!form)
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 bg-paper px-6 text-center">
        <h1 className="text-2xl font-semibold">Form not found</h1>
        <p className="max-w-md text-ink/60">
          This demo stores forms in the browser it was built in, so a form link only opens on the same browser
          (or after you build the form here).
        </p>
      </div>
    );
  return (
    <div className="h-screen">
      <FormRunner key={form.id + (preview ? "p" : "l")} form={form} mode={preview ? "preview" : "live"} hidden={hidden} embed={embed} />
    </div>
  );
}

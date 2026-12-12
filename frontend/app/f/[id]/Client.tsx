"use client";

import { PageLoader } from "@/components/ui/PageLoader";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { publicApi } from "@/lib/publicApi";
import type { Form } from "@/lib/types";
import { FormRunner } from "@/components/respond/FormRunner";
import { Laptop, RotateCcw, Smartphone, Tablet, X } from "lucide-react";

type Device = "desktop" | "tablet" | "mobile";
const DEVICES: { id: Device; label: string; width: string; Icon: typeof Laptop }[] = [
  { id: "desktop", label: "Desktop", width: "100%", Icon: Laptop },
  { id: "tablet", label: "Tablet", width: "768px", Icon: Tablet },
  { id: "mobile", label: "Mobile", width: "390px", Icon: Smartphone },
];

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
  const [device, setDevice] = useState<Device>("desktop");
  const [run, setRun] = useState(0);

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

  if (!settled || (preview && status === "booting")) return <PageLoader />;
  if (!form)
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 bg-paper px-6 text-center">
        <h1 className="text-2xl font-semibold">Form not found</h1>
        <p className="max-w-md text-ink/60">This link may be wrong, or the form hasn&apos;t been published yet.</p>
      </div>
    );
  if (preview && !embed) {
    const d = DEVICES.find((x) => x.id === device)!;
    const close = () => { if (window.history.length > 1 && document.referrer) window.history.back(); else window.close(); };
    return (
      <div className="flex h-screen flex-col bg-surface">
        <div className="flex justify-center py-4">
          <div role="toolbar" aria-label="Preview options" className="flex items-center gap-1 rounded-xl bg-paper p-1.5 shadow-sm">
            <button onClick={close} aria-label="Close preview" title="Close" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-lilac"><X size={18} /></button>
            <span className="mx-1 h-5 w-px bg-line" />
            {DEVICES.map(({ id: did, label, Icon }) => (
              <button key={did} onClick={() => setDevice(did)} aria-label={`${label} preview`} aria-pressed={device === did} title={label}
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${device === did ? "bg-surface shadow-sm" : "hover:bg-lilac"}`}><Icon size={18} /></button>
            ))}
            <span className="mx-1 h-5 w-px bg-line" />
            <button onClick={() => setRun((n) => n + 1)} aria-label="Restart preview" title="Restart" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-lilac"><RotateCcw size={16} /></button>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 justify-center px-5 pb-5">
          <div className="h-full overflow-hidden rounded-xl border border-line shadow-sm transition-[width] duration-300" style={{ width: d.width, maxWidth: "100%" }}>
            <FormRunner key={`${form.id}p${run}${device}`} form={form} mode="preview" hidden={hidden} compact={device === "mobile"} />
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="h-screen">
      <FormRunner key={form.id + (preview ? "p" : "l")} form={form} mode={preview ? "preview" : "live"} hidden={hidden} embed={embed} />
    </div>
  );
}

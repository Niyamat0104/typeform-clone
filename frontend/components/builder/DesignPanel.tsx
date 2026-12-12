"use client";

import { Plus, Save, Trash2, X } from "lucide-react";
import type { Form, Theme } from "@/lib/types";
import { FONTS } from "@/lib/questionTypes";
import { PRESET_THEMES } from "@/lib/themes";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/id";
import { Label, cn, fileToDataUrl, inputCls } from "@/components/ui/ui";
import { useState } from "react";

function Swatch({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 text-[14px]">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-[12px] text-ink/50">{value}</span>
        <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-8 cursor-pointer rounded border border-line bg-transparent p-0.5" />
      </span>
    </label>
  );
}

function Mini({ t, active, onClick, onDelete }: { t: Theme; active: boolean; onClick: () => void; onDelete?: () => void }) {
  return (
    <div className="group relative">
      <button onClick={onClick} aria-label={`Apply theme ${t.name}`} className={cn("flex h-20 w-full flex-col justify-center gap-1 rounded-lg px-3 text-left ring-offset-2", active ? "ring-2 ring-plum-600" : "ring-1 ring-line")}
        style={{ background: t.background, fontFamily: t.font }}>
        <span className="text-[13px] font-semibold" style={{ color: t.question }}>Aa</span>
        <span className="h-1.5 w-10 rounded" style={{ background: t.answer }} />
        <span className="h-2 w-6 rounded-sm" style={{ background: t.button }} />
      </button>
      <span className="mt-1 block truncate text-center text-[11px] text-ink/60">{t.name}</span>
      {onDelete && <button aria-label="Delete theme" onClick={onDelete} className="absolute right-1 top-1 hidden rounded bg-surface/90 p-0.5 group-hover:block"><Trash2 size={12} /></button>}
    </div>
  );
}

export function DesignPanel({ form, update, onClose }: { form: Form; update: (fn: (f: Form) => void) => void; onClose: () => void }) {
  const t = form.theme;
  const { themes, saveTheme, deleteTheme, org } = useStore();
  const [err, setErr] = useState("");
  const set = (p: Partial<Theme>) => update((f) => { Object.assign(f.theme, p); });
  const apply = (th: Theme) => update((f) => { f.theme = { ...th, id: th.id }; });
  const kit = org.brandKit;
  const brandTheme: Theme = { id: "brand-kit", name: kit.name || "Brand kit", font: kit.font, background: kit.background, question: kit.question, answer: kit.answer, button: kit.button, buttonText: kit.buttonText, radius: "md", logo: kit.logo, logoAlign: "left" };

  const upload = async (file: File | undefined, key: "logo" | "bgImage") => {
    if (!file) return;
    try { setErr(""); set({ [key]: await fileToDataUrl(file, 1.5) }); } catch (e) { setErr((e as Error).message); }
  };

  return (
    <aside className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto rounded-2xl border border-line bg-surface" aria-label="Design panel">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="text-[15px] font-semibold">Design</h2>
        <button onClick={onClose} aria-label="Close design panel" className="rounded p-1 hover:bg-lilac"><X size={16} /></button>
      </div>

      <section className="border-b border-line px-5 py-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink/45">Themes</h3>
          <button
            onClick={() => { const nt: Theme = { ...t, id: uid("t"), name: `Theme ${themes.length + 1}` }; saveTheme(nt); apply(nt); }}
            className="flex items-center gap-1 rounded-md bg-lilac px-2 py-1 text-[12px] font-medium text-plum-600" aria-label="Create new theme"
          ><Plus size={13} /> New theme</button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Mini t={brandTheme} active={t.id === "brand-kit"} onClick={() => apply(brandTheme)} />
          {PRESET_THEMES.map((p) => <Mini key={p.id} t={p} active={t.id === p.id} onClick={() => apply(p)} />)}
          {themes.map((p) => <Mini key={p.id} t={p} active={t.id === p.id} onClick={() => apply(p)} onDelete={() => deleteTheme(p.id)} />)}
        </div>
        <p className="mt-3 text-[12px] text-ink/50">The first tile is your organization&apos;s brand kit (edit it in Organization settings). Saved themes can be reused on any form.</p>
      </section>

      <section className="space-y-3 border-b border-line px-5 py-4">
        <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink/45">Customize</h3>
        <div><Label>Theme name</Label><input className={inputCls} value={t.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><Label>Font</Label>
          <select className={inputCls} value={t.font} onChange={(e) => set({ font: e.target.value })} aria-label="Font">
            {FONTS.map((f) => <option key={f.label} value={f.value}>{f.label}</option>)}
          </select>
        </div>
        <Swatch label="Questions" value={t.question} onChange={(v) => set({ question: v })} />
        <Swatch label="Answers" value={t.answer} onChange={(v) => set({ answer: v })} />
        <Swatch label="Buttons" value={t.button} onChange={(v) => set({ button: v })} />
        <Swatch label="Button text" value={t.buttonText} onChange={(v) => set({ buttonText: v })} />
        <Swatch label="Background" value={t.background} onChange={(v) => set({ background: v })} />
        <div><Label>Button shape</Label>
          <div className="grid grid-cols-4 gap-1.5">{(["none", "sm", "md", "full"] as const).map((r) => (
            <button key={r} onClick={() => set({ radius: r })} className={cn("rounded-lg border py-1.5 text-[12px]", t.radius === r ? "border-plum-600 bg-lilac" : "border-line")}>{r === "none" ? "Square" : r === "sm" ? "Small" : r === "md" ? "Round" : "Pill"}</button>
          ))}</div>
        </div>
      </section>

      <section className="space-y-3 border-b border-line px-5 py-4">
        <h3 className="text-[12px] font-semibold uppercase tracking-wide text-ink/45">Logo &amp; background</h3>
        {t.logo ? (
          <div className="flex items-center gap-3">
            <img src={t.logo} alt="Logo" className="h-10 max-w-[120px] rounded bg-ink/5 object-contain p-1" />
            <button onClick={() => set({ logo: undefined })} className="text-[13px] text-red-600">Remove</button>
          </div>
        ) : (
          <label className="block cursor-pointer rounded-lg border border-dashed border-line py-3 text-center text-[13px] text-ink/60 hover:bg-lilac">
            Upload your logo
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "logo")} />
          </label>
        )}
        <div className="flex gap-1.5">{(["left", "center", "right"] as const).map((a) => (
          <button key={a} onClick={() => set({ logoAlign: a })} className={cn("flex-1 rounded-lg border py-1.5 text-[12px] capitalize", t.logoAlign === a ? "border-plum-600 bg-lilac" : "border-line")}>{a}</button>
        ))}</div>
        {t.bgImage ? (
          <button onClick={() => set({ bgImage: undefined })} className="text-[13px] text-red-600">Remove background image</button>
        ) : (
          <label className="block cursor-pointer rounded-lg border border-dashed border-line py-3 text-center text-[13px] text-ink/60 hover:bg-lilac">
            Upload background image
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "bgImage")} />
          </label>
        )}
        {err && <p className="text-[12px] text-red-600">{err}</p>}
      </section>

      <section className="px-5 py-4">
        <button
          onClick={() => { const nt: Theme = { ...t, id: themes.some((x) => x.id === t.id) ? t.id : uid("t") }; saveTheme(nt); apply(nt); }}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-plum-600 py-2.5 text-[14px] font-medium text-white hover:bg-plum-500"
        ><Save size={15} /> Save theme to reuse on other forms</button>
      </section>
    </aside>
  );
}

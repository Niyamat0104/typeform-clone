"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, SlidersHorizontal, Trash2, X } from "lucide-react";
import type { Form, Theme } from "@/lib/types";
import { PRESET_THEMES } from "@/lib/themes";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/id";
import { cn } from "@/components/ui/ui";

interface Props {
  form: Form;
  update: (fn: (f: Form) => void) => void;
  onClose: () => void;
  onCustomize: () => void;
}

function ThemeCard({ t, active, onPick, onDelete }: { t: Theme; active: boolean; onPick: () => void; onDelete?: () => void }) {
  return (
    <div className={cn("group relative overflow-hidden rounded-xl border-2 bg-surface", active ? "border-plum-600" : "border-line hover:border-plum-400")}>
      <button onClick={onPick} aria-pressed={active} aria-label={`Use theme ${t.name}`} className="block w-full text-left">
        <span className="block px-4 py-4" style={{ backgroundColor: t.background, fontFamily: t.font }}>
          <span className="block text-[14px]" style={{ color: t.question }}>Question</span>
          <span className="block text-[14px]" style={{ color: t.answer }}>Answer</span>
          <span className="mt-3 block h-5 w-12 rounded" style={{ backgroundColor: t.button }} />
        </span>
        <span className="block truncate px-3 py-2.5 text-[14px]">{t.name}</span>
      </button>
      {onDelete && <button onClick={onDelete} aria-label={`Delete theme ${t.name}`} className="absolute bottom-1.5 right-1.5 hidden rounded p-1 text-ink/50 hover:bg-lilac hover:text-red-600 group-hover:block"><Trash2 size={14} /></button>}
    </div>
  );
}

/** Floating theme picker under the Design button: My themes and the Gallery. */
export function DesignPopover({ form, update, onClose, onCustomize }: Props) {
  const [tab, setTab] = useState<"mine" | "gallery">("mine");
  const { themes, saveTheme, deleteTheme, org } = useStore();
  const t = form.theme;
  const kit = org.brandKit;
  const brand: Theme = { id: "brand-kit", name: kit.name || "Brand kit", font: kit.font, background: kit.background, question: kit.question, answer: kit.answer, button: kit.button, buttonText: kit.buttonText, radius: "md", logo: kit.logo, logoAlign: "left" };
  const apply = (th: Theme) => update((f) => { f.theme = { ...th }; });
  const known = [brand, ...PRESET_THEMES, ...themes].some((x) => x.id === t.id);

  return (
    <div role="dialog" aria-label="Design themes" className="absolute left-[120px] top-[70px] z-30 w-[min(640px,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface shadow-2xl">
      <div className="flex items-center justify-between px-5 py-3.5">
        <h2 className="text-[15px] font-medium">Design</h2>
        <button onClick={onClose} aria-label="Close design" className="rounded p-1 hover:bg-lilac"><X size={17} /></button>
      </div>
      <div className="mx-3 mb-3 rounded-xl bg-paper px-3 pb-4 pt-2">
        <div className="flex gap-1 border-b border-line">
          {([["mine", "My themes"], ["gallery", "Gallery"]] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} aria-pressed={tab === id}
              className={cn("-mb-px border-b-2 px-3 py-2.5 text-[15px]", tab === id ? "border-ink text-ink" : "border-transparent text-ink/60")}>{label}</button>
          ))}
        </div>

        {tab === "mine" ? (
          <div className="max-h-[420px] overflow-y-auto">
            <div className="flex items-center justify-between py-4">
              <h3 className="text-[15px] font-medium">Brand kit themes</h3>
              <Link href="/settings/organization#brand-kit" className="rounded-lg border border-line bg-surface px-3 py-1 text-[13px] hover:bg-lilac">Manage</Link>
            </div>
            <div className="grid grid-cols-3 gap-3 border-b border-line pb-5"><ThemeCard t={brand} active={t.id === "brand-kit"} onPick={() => apply(brand)} /></div>

            <div className="flex items-center justify-between py-4">
              <h3 className="text-[15px] font-medium">My themes</h3>
              <button onClick={() => { const nt: Theme = { ...t, id: uid("t"), name: `My theme ${themes.length + 1}` }; saveTheme(nt); apply(nt); }} aria-label="Save current look as a new theme" className="rounded-lg border border-line bg-surface p-1.5 hover:bg-lilac"><Plus size={15} /></button>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {!known && <ThemeCard t={t} active onPick={() => undefined} />}
              {themes.map((p) => <ThemeCard key={p.id} t={p} active={t.id === p.id} onPick={() => apply(p)} onDelete={() => deleteTheme(p.id)} />)}
            </div>
            {themes.length === 0 && known && <p className="mt-1 text-[13px] text-ink/50">Press + to save the current look as a theme you can reuse on any form.</p>}
          </div>
        ) : (
          <div className="grid max-h-[420px] grid-cols-3 gap-3 overflow-y-auto pt-4">
            {PRESET_THEMES.map((p) => <ThemeCard key={p.id} t={p} active={t.id === p.id} onPick={() => apply(p)} />)}
          </div>
        )}

        <button onClick={onCustomize} className="mt-4 flex items-center gap-2 text-[14px] font-medium text-plum-600 hover:underline"><SlidersHorizontal size={15} /> Customize colors, fonts and images</button>
      </div>
    </div>
  );
}

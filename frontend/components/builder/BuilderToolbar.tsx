"use client";

import { Languages, PanelRight, Palette, Play, Plus, Settings, Smartphone, Sparkles, User } from "lucide-react";
import { cn } from "@/components/ui/ui";

export type Panel = "settings" | "design" | "ai";

interface Props {
  onAdd: () => void;
  panel: Panel;
  designOpen: boolean;
  toggleDesign: () => void;
  setPanel: (p: Panel) => void;
  mobile: boolean;
  toggleMobile: () => void;
  previewHref: string;
  onTranslations: () => void;
  onSettings: () => void;
  syncContacts: boolean;
  toggleSync: () => void;
  railOpen: boolean;
  toggleRail: () => void;
}

function Tool({ label, on, onClick, children }: { label: string; on?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} aria-pressed={on}
      className={cn("flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[14px]", on ? "bg-lilac text-plum-600" : "text-ink/70 hover:bg-lilac")}>
      {children}
    </button>
  );
}

/** Row of editing tools above the three panels. */
export function BuilderToolbar(p: Props) {
  return (
    <div className="mx-3 mt-3 flex shrink-0 items-center gap-1 overflow-x-auto rounded-2xl border border-line bg-surface px-2.5 py-2">
      <button onClick={p.onAdd} className="mr-1 flex shrink-0 items-center gap-2 rounded-lg bg-night px-4 py-2 text-[14px] font-medium text-white hover:opacity-90">
        <Plus size={16} /> Add content
      </button>
      <Tool label="Design" on={p.designOpen || p.panel === "design"} onClick={p.toggleDesign}><Palette size={16} /><span className="hidden lg:inline">Design</span></Tool>
      <span className="mx-1 h-5 w-px bg-line" />
      <Tool label="Mobile preview" on={p.mobile} onClick={p.toggleMobile}><Smartphone size={16} /></Tool>
      <a href={p.previewHref} target="_blank" rel="noreferrer" aria-label="Preview form" title="Preview form" className="flex items-center rounded-lg px-2.5 py-2 text-ink/70 hover:bg-lilac"><Play size={16} /></a>
      <span className="mx-1 h-5 w-px bg-line" />
      <Tool label="AI assistant" on={p.panel === "ai"} onClick={() => p.setPanel(p.panel === "ai" ? "settings" : "ai")}><Sparkles size={16} /></Tool>
      <Tool label="Translations" onClick={p.onTranslations}><Languages size={16} /></Tool>
      <Tool label="Form settings" onClick={p.onSettings}><Settings size={16} /></Tool>
      <div className="ml-auto flex shrink-0 items-center gap-1 pl-3">
        <Tool label="Sync to contacts" on={p.syncContacts} onClick={p.toggleSync}><User size={16} /><span className="hidden md:inline">Sync to contacts</span></Tool>
        <span className="mx-1 h-5 w-px bg-line" />
        <Tool label="Toggle side panel" on={p.railOpen} onClick={p.toggleRail}><PanelRight size={16} /></Tool>
      </div>
    </div>
  );
}

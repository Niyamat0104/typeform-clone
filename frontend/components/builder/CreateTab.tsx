"use client";

import { useState } from "react";
import { GitBranch, Palette, Settings, Sparkles } from "lucide-react";
import { useForm } from "@/lib/useForm";
import { makeField } from "@/lib/questionTypes";
import { uid } from "@/lib/id";
import type { FieldType } from "@/lib/types";
import { cn } from "@/components/ui/ui";
import { Outline, type Sel } from "./Outline";
import { Canvas } from "./Canvas";
import { FieldSettings } from "./FieldSettings";
import { DesignPanel } from "./DesignPanel";
import { AddContentModal } from "./AddContentModal";
import { AiAssistant } from "./AiAssistant";
import { LogicEditor } from "./LogicEditor";
import { SettingsModal } from "./SettingsModal";
import { WorkflowTab } from "./WorkflowTab";

export function CreateTab({ id }: { id: string }) {
  const { form, update } = useForm(id);
  const [sub, setSub] = useState<"content" | "workflow">("content");
  const [rawSel, setSel] = useState<Sel>({ kind: "field", id: "" });
  const [panel, setPanel] = useState<"settings" | "design" | "ai">("settings");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [adding, setAdding] = useState<{ pageId?: string } | null>(null);
  const [logicPage, setLogicPage] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  if (!form) return null;

  // keep the selection valid (derived, so deleting the selected item falls back to the first question)
  const valid =
    rawSel.kind === "welcome" ? form.welcome.enabled :
    rawSel.kind === "ending" ? form.endings.some((e) => e.id === rawSel.id) :
    form.pages.some((p) => p.fields.some((f) => f.id === rawSel.id));
  const sel: Sel = valid ? rawSel : { kind: "field", id: form.pages[0]?.fields[0]?.id ?? "" };


  const addField = (type: FieldType) => {
    const field = makeField(type);
    update((f) => {
      if (adding?.pageId) f.pages.find((p) => p.id === adding.pageId)?.fields.push(field);
      else f.pages.push({ id: uid("p"), fields: [field] });
    });
    setSel({ kind: "field", id: field.id });
    setAdding(null);
  };
  const addEnding = (redirect: boolean) => {
    const e = { id: uid("e"), kind: (redirect ? "redirect" : "ending") as "redirect" | "ending", title: redirect ? "Redirecting you…" : "Thank you!", description: "", redirectUrl: "" };
    update((f) => { f.endings.push(e); });
    setSel({ kind: "ending", id: e.id });
  };

  const subTab = (k: "content" | "workflow", label: string, Icon?: typeof GitBranch) => (
    <button key={k} onClick={() => setSub(k)} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px]", sub === k ? "bg-lilac font-medium text-plum-600" : "text-ink/60 hover:bg-lilac/60")}>
      {Icon && <Icon size={15} />}{label}
    </button>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-line bg-white px-3 py-2">
        <div className="flex gap-1">{subTab("content", "Content")}{subTab("workflow", "Workflow", GitBranch)}</div>
        <div className="flex items-center gap-1">
          <button onClick={() => { setSub("content"); setPanel("ai"); }} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px]", panel === "ai" && sub === "content" ? "bg-lilac text-plum-600" : "text-ink/70 hover:bg-lilac")}><Sparkles size={15} /><span className="hidden md:inline">AI assistant</span></button>
          <button onClick={() => { setSub("content"); setPanel(panel === "design" ? "settings" : "design"); }} aria-pressed={panel === "design"} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px]", panel === "design" && sub === "content" ? "bg-lilac text-plum-600" : "text-ink/70 hover:bg-lilac")}><Palette size={15} /><span className="hidden md:inline">Design</span></button>
          <button onClick={() => setSettingsOpen(true)} aria-label="Form settings" className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[14px] text-ink/70 hover:bg-lilac"><Settings size={15} /><span className="hidden md:inline">Settings</span></button>
        </div>
      </div>

      {sub === "content" ? (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <Outline form={form} sel={sel} setSel={setSel} update={update} onAdd={() => setAdding({})} onAddEnding={addEnding} />
          <Canvas form={form} sel={sel} setSel={setSel} update={update} device={device} setDevice={setDevice} onAddToPage={(pageId) => setAdding({ pageId })} />
          {panel === "design" ? <DesignPanel form={form} update={update} onClose={() => setPanel("settings")} />
            : panel === "ai" ? <AiAssistant form={form} update={update} onClose={() => setPanel("settings")} />
            : <FieldSettings form={form} sel={sel} setSel={setSel} update={update} openLogic={setLogicPage} />}
        </div>
      ) : (
        <div className="min-h-0 flex-1 bg-paper"><WorkflowTab form={form} update={update} openLogic={setLogicPage} /></div>
      )}

      <AddContentModal open={!!adding} onClose={() => setAdding(null)} onPick={addField} intoPage={!!adding?.pageId} />
      <LogicEditor form={form} pageId={logicPage} onClose={() => setLogicPage(null)} update={update} />
      <SettingsModal form={form} update={update} open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

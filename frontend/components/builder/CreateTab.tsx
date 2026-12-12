"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "@/lib/useForm";
import { makeField, mkChoice } from "@/lib/questionTypes";
import { uid } from "@/lib/id";
import type { FieldType } from "@/lib/types";
import type { Sel } from "./Outline";
import { Canvas } from "./Canvas";
import { FieldSettings } from "./FieldSettings";
import { DesignPanel } from "./DesignPanel";
import { AiAssistant } from "./AiAssistant";
import { LogicEditor } from "./LogicEditor";
import { SettingsModal } from "./SettingsModal";
import { DesignPopover } from "./DesignPopover";
import { AddContentModal } from "./AddContentModal";
import { BuilderToolbar, type Panel } from "./BuilderToolbar";
import { LeftRail } from "./LeftRail";
import { LogicCard, CommentsCard } from "./RightRail";
import { useAiEdit } from "./useAiEdit";
import type { ImportedQuestion } from "./addcontent/ImportTab";

/** The Content tab: toolbar + left rail (pages) + canvas + right rail (settings, logic). */
export function CreateTab({ id }: { id: string }) {
  const router = useRouter();
  const { form, update } = useForm(id);
  const [rawSel, setSel] = useState<Sel>({ kind: "field", id: "" });
  const [panel, setPanel] = useState<Panel>("settings");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [railOpen, setRailOpen] = useState(true);
  const [designOpen, setDesignOpen] = useState(false);
  const [adding, setAdding] = useState<{ pageId?: string } | null>(null);
  const [logicPage, setLogicPage] = useState<string | null>(null);
  const [settings, setSettings] = useState<null | "general" | "translations">(null);
  const runAi = useAiEdit(form, update);

  if (!form) return null;

  // keep the selection valid (derived, so deleting the selected item falls back to the first question)
  const valid =
    rawSel.kind === "welcome" ? form.welcome.enabled :
    rawSel.kind === "ending" ? form.endings.some((e) => e.id === rawSel.id) :
    form.pages.some((p) => p.fields.some((f) => f.id === rawSel.id));
  const sel: Sel = valid ? rawSel : { kind: "field", id: form.pages[0]?.fields[0]?.id ?? "" };

  /** Adds a question: into a page, before a given question's page (drag and drop), or as a new last page. */
  const addField = (type: FieldType, opts?: { checkbox?: boolean }, beforeFieldId?: string | null) => {
    const field = makeField(type);
    if (opts?.checkbox) { field.multiple = true; field.title = "Select all that apply"; }
    update((f) => {
      const before = beforeFieldId ? f.pages.findIndex((p) => p.fields.some((x) => x.id === beforeFieldId)) : -1;
      if (adding?.pageId) f.pages.find((p) => p.id === adding.pageId)?.fields.push(field);
      else if (before >= 0) f.pages.splice(before, 0, { id: uid("p"), fields: [field] });
      else f.pages.push({ id: uid("p"), fields: [field] });
    });
    setSel({ kind: "field", id: field.id });
  };
  const addEnding = (redirect: boolean) => {
    const e = { id: uid("e"), kind: (redirect ? "redirect" : "ending") as "redirect" | "ending", title: redirect ? "Redirecting you…" : "Thank you!", description: "", redirectUrl: "" };
    update((f) => { f.endings.push(e); });
    setSel({ kind: "ending", id: e.id });
  };
  const addWelcome = () => { update((f) => { f.welcome.enabled = true; }); setSel({ kind: "welcome" }); };
  const importQuestions = (qs: ImportedQuestion[]) => {
    const fields = qs.map((q) => {
      const f = makeField(q.choices.length ? "multiple_choice" : "short_text", q.title);
      if (q.choices.length) f.choices = q.choices.map(mkChoice);
      return f;
    });
    update((f) => { fields.forEach((fl) => f.pages.push({ id: uid("p"), fields: [fl] })); });
    if (fields.length) setSel({ kind: "field", id: fields[fields.length - 1].id });
  };

  const syncContacts = form.settings.syncContacts !== false;

  return (
    <div className="relative flex h-full flex-col bg-surface">
      <BuilderToolbar
        onAdd={() => setAdding({})}
        panel={panel} setPanel={setPanel}
        designOpen={designOpen} toggleDesign={() => { setDesignOpen((v) => !v); if (panel === "design") setPanel("settings"); }}
        mobile={device === "mobile"} toggleMobile={() => setDevice((d) => (d === "mobile" ? "desktop" : "mobile"))}
        previewHref={`/f/${form.share.slug}?preview=1`}
        onTranslations={() => setSettings("translations")} onSettings={() => setSettings("general")}
        syncContacts={syncContacts} toggleSync={() => update((f) => { f.settings.syncContacts = !syncContacts; })}
        railOpen={railOpen} toggleRail={() => setRailOpen((v) => !v)}
      />

      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3 md:flex-row">
        <LeftRail form={form} sel={sel} setSel={setSel} update={update} onAdd={() => setAdding({})} onAddEnding={addEnding}
          onDropEntry={(entry, beforeId) => { addField(entry.type, { checkbox: entry.checkbox }, beforeId); setAdding(null); }} />
        <Canvas form={form} sel={sel} setSel={setSel} update={update} device={device} onAddToPage={(pageId) => setAdding({ pageId })} />
        {railOpen && (
          <div className="flex min-h-0 w-full shrink-0 flex-col gap-3 md:w-[330px]">
            {panel === "design" ? <DesignPanel form={form} update={update} onClose={() => setPanel("settings")} />
              : panel === "ai" ? <AiAssistant form={form} update={update} onClose={() => setPanel("settings")} />
              : <FieldSettings form={form} sel={sel} setSel={setSel} update={update} openLogic={setLogicPage} />}
            <LogicCard form={form} sel={sel} openLogic={setLogicPage} />
            <CommentsCard />
          </div>
        )}
      </div>

      {designOpen && (
        <DesignPopover form={form} update={update} onClose={() => setDesignOpen(false)}
          onCustomize={() => { setDesignOpen(false); setPanel("design"); setRailOpen(true); }} />
      )}

      <AddContentModal
        open={!!adding} onClose={() => setAdding(null)} intoPage={!!adding?.pageId}
        onPickField={addField} onAddWelcome={addWelcome} onAddEnding={addEnding}
        onImport={importQuestions} onAi={runAi} onOpenApps={() => router.push(`/forms/${id}/connect`)}
      />
      <LogicEditor form={form} pageId={logicPage} onClose={() => setLogicPage(null)} update={update} />
      <SettingsModal key={settings ?? "closed"} form={form} update={update} open={!!settings} onClose={() => setSettings(null)} initialTab={settings ?? "general"} />
    </div>
  );
}

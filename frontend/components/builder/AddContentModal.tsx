"use client";

import { useState } from "react";
import type { FieldType } from "@/lib/types";
import { Modal, cn } from "@/components/ui/ui";
import { ElementsTab } from "./addcontent/ElementsTab";
import { ImportTab, type ImportedQuestion } from "./addcontent/ImportTab";
import { AiTab } from "./addcontent/AiTab";
import type { Entry } from "./addcontent/catalog";

type Tab = "elements" | "import" | "ai";
const TABS: [Tab, string][] = [["elements", "Add form elements"], ["import", "Import questions"], ["ai", "Create with AI"]];

interface Props {
  open: boolean;
  onClose: () => void;
  /** adding into an existing page rather than as a new page */
  intoPage: boolean;
  onPickField: (t: FieldType, opts?: { checkbox?: boolean }) => void;
  onAddWelcome: () => void;
  onAddEnding: (redirect: boolean) => void;
  onImport: (qs: ImportedQuestion[]) => void;
  onAi: (text: string) => string;
  onOpenApps: () => void;
}

/** "Add content" dialog: elements, import, or AI. Each tab lives in ./addcontent. */
export function AddContentModal({ open, onClose, intoPage, onPickField, onAddWelcome, onAddEnding, onImport, onAi, onOpenApps }: Props) {
  const [tab, setTab] = useState<Tab>("elements");
  const [dragging, setDragging] = useState(false);
  const close = () => { setTab("elements"); setDragging(false); onClose(); };

  const pick = (e: Entry) => {
    const a = e.action;
    if (a.kind === "field") onPickField(a.type, { checkbox: a.checkbox });
    else if (a.kind === "welcome") onAddWelcome();
    else if (a.kind === "ending") onAddEnding(a.redirect);
    close();
  };

  return (
    <div className={dragging && open ? "pointer-events-none opacity-0" : undefined} aria-hidden={dragging && open}>
    <Modal open={open} onClose={close} width="max-w-5xl"
      header={
        <div className="flex gap-1" role="tablist">
          {TABS.filter(([k]) => !(intoPage && k !== "elements")).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={cn("rounded-lg px-3 py-1.5 text-[15px]", tab === k ? "bg-lilac font-semibold text-plum-600" : "text-ink/65 hover:bg-lilac/60")}>{l}</button>
          ))}
        </div>
      }>
      {tab === "elements" && <ElementsTab intoPage={intoPage} onDragState={intoPage ? undefined : setDragging} onPick={pick} onOpenApps={() => { close(); onOpenApps(); }} />}
      {tab === "import" && <ImportTab onImport={(qs) => { onImport(qs); close(); }} />}
      {tab === "ai" && <AiTab run={onAi} />}
    </Modal>
    </div>
  );
}

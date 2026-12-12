"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Modal, cn, inputCls } from "@/components/ui/ui";
import { RailHeading } from "./RailLayout";

/** Left rail of the Forms page: switch, add, rename and delete workspaces. */
export function WorkspaceRail() {
  const router = useRouter();
  const { workspaces, activeWorkspaceId, setActiveWorkspace, addWorkspace, renameWorkspace, deleteWorkspace } = useStore();
  const [modal, setModal] = useState<{ id?: string; name: string } | null>(null);

  return (
    <>
      <RailHeading action={<button onClick={() => setModal({ name: "" })} aria-label="New workspace" className="rounded p-1 text-plum-600 hover:bg-lilac"><Plus size={15} /></button>}>Workspaces</RailHeading>
      <ul className="space-y-0.5">
        {workspaces.map((w) => (
          <li key={w.id} className="group flex items-center">
            <button onClick={() => { setActiveWorkspace(w.id); router.push("/forms"); }}
              className={cn("flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left text-[14px]", w.id === activeWorkspaceId ? "bg-lilac font-medium text-plum-600" : "hover:bg-lilac/60")}>
              {w.id === activeWorkspaceId ? <Check size={14} /> : <span className="w-3.5" />}
              <span className="truncate">{w.name}</span>
            </button>
            <button aria-label={`Rename ${w.name}`} onClick={() => setModal({ id: w.id, name: w.name })} className="hidden rounded p-1 text-ink/45 hover:bg-lilac group-hover:block"><Pencil size={13} /></button>
          </li>
        ))}
      </ul>
      <button onClick={() => setModal({ name: "" })} className="mt-1 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-[14px] text-ink/60 hover:bg-lilac"><Plus size={14} /> New workspace</button>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.id ? "Rename workspace" : "New workspace"} width="max-w-md"
        footer={<>
          {modal?.id && workspaces.length > 1 && (
            <Button variant="ghost" className="mr-auto text-red-600" onClick={() => { if (confirm("Delete this workspace and all its forms?")) { deleteWorkspace(modal.id!); setModal(null); } }}><Trash2 size={14} /> Delete</Button>
          )}
          <Button variant="secondary" onClick={() => setModal(null)}>Cancel</Button>
          <Button disabled={!modal?.name.trim()} onClick={() => { if (modal?.id) renameWorkspace(modal.id, modal.name.trim()); else addWorkspace(modal!.name.trim()); setModal(null); }}>Save</Button>
        </>}>
        <input autoFocus className={inputCls} value={modal?.name ?? ""} onChange={(e) => setModal((m) => m && { ...m, name: e.target.value })} placeholder="Workspace name" />
      </Modal>
    </>
  );
}

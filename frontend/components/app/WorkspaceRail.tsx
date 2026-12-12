"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowUp, ChevronUp, Folder, Plus, Pencil, Search, Sparkles, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { Button, Modal, cn, inputCls } from "@/components/ui/ui";

/** Left rail of the Forms page: create, search, workspaces, usage and the AI shortcut. */
export function WorkspaceRail({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  const router = useRouter();
  const { workspaces, activeWorkspaceId, setActiveWorkspace, addWorkspace, renameWorkspace, deleteWorkspace, forms, responses } = useStore();
  const [modal, setModal] = useState<{ id?: string; name: string } | null>(null);
  const [open, setOpen] = useState(true);
  const [ask, setAsk] = useState("");

  const perWorkspace = useMemo(() => {
    const m: Record<string, number> = {};
    forms.forEach((f) => { m[f.workspaceId] = (m[f.workspaceId] ?? 0) + 1; });
    return m;
  }, [forms]);
  const collected = useMemo(() => responses.filter((r) => r.completed).length, [responses]);

  const go = () => { const t = ask.trim(); router.push(t ? `/forms/create?prompt=${encodeURIComponent(t)}` : "/forms/create"); };

  return (
    <div className="flex flex-1 flex-col">
      <Link href="/forms/create" className="flex items-center justify-center gap-2 rounded-xl bg-night px-4 py-3 text-[15px] font-medium text-white hover:opacity-90"><Plus size={17} /> Create form</Link>

      <label className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-ink/60 focus-within:bg-surface">
        <Search size={17} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search forms" className="w-full bg-transparent text-[15px] text-ink outline-none placeholder:text-ink/60" />
      </label>

      <div className="mt-4 flex items-center justify-between px-3 text-[15px]">
        <span className="flex items-center gap-3 text-ink/70"><Folder size={17} /> Workspaces</span>
        <button onClick={() => setModal({ name: "" })} aria-label="New workspace" className="rounded-lg border border-line bg-surface p-1.5 hover:bg-lilac"><Plus size={15} /></button>
      </div>

      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-3 flex items-center justify-between px-3 py-1 text-[14px] text-ink/70">
        Private <ChevronUp size={15} className={cn("transition", !open && "rotate-180")} />
      </button>
      {open && (
        <ul className="mt-1 space-y-0.5">
          {workspaces.map((w) => (
            <li key={w.id} className="group flex items-center">
              <button onClick={() => { setActiveWorkspace(w.id); router.push("/forms"); }}
                className={cn("flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-[15px]", w.id === activeWorkspaceId ? "bg-line/60 font-medium" : "hover:bg-line/40")}>
                <span className="truncate">{w.name}</span>
                <span className="text-[13px] text-ink/60">{perWorkspace[w.id] ?? 0}</span>
              </button>
              <button aria-label={`Rename ${w.name}`} onClick={() => setModal({ id: w.id, name: w.name })} className="hidden rounded p-1.5 text-ink/45 hover:bg-line/50 group-hover:block"><Pencil size={13} /></button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-8">
        <div className="rounded-xl px-3 py-3">
          <p className="text-[15px]">Responses collected</p>
          <p className="mt-2 text-[13px] text-ink/60"><span className="text-[15px] font-medium text-ink">{collected}</span> · no limit</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-3 flex items-center gap-2 rounded-2xl border border-line bg-surface px-3 py-2.5 shadow-sm">
          <Sparkles size={16} className="shrink-0 text-plum-600" />
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Ask Askly AI" aria-label="Ask Askly AI to create a form" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink/50" />
          <button aria-label="Create with AI" className={cn("rounded-lg p-1.5", ask.trim() ? "bg-plum-600 text-white" : "bg-lilac text-plum-600")}><ArrowUp size={15} /></button>
        </form>
      </div>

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
    </div>
  );
}

"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { TYPES } from "@/lib/questionTypes";
import type { FieldType } from "@/lib/types";
import { Modal, inputCls } from "@/components/ui/ui";

export function AddContentModal({ open, onClose, onPick, intoPage }: { open: boolean; onClose: () => void; onPick: (t: FieldType) => void; intoPage: boolean }) {
  const [q, setQ] = useState("");
  const list = TYPES.filter((t) => (t.label + t.blurb + t.group).toLowerCase().includes(q.toLowerCase()));
  const groups = [...new Set(list.map((t) => t.group))];
  return (
    <Modal open={open} onClose={() => { setQ(""); onClose(); }} title={intoPage ? "Add a question to this page" : "Add content"} width="max-w-3xl">
      <div className="relative mb-5">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
        <input autoFocus className={`${inputCls} pl-9`} placeholder="Search question types" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {groups.length === 0 && <p className="py-8 text-center text-ink/50">No question types match “{q}”.</p>}
      {groups.map((g) => (
        <div key={g} className="mb-5">
          <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink/45">{g}</h3>
          <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {list.filter((t) => t.group === g).map((t) => (
              <button key={t.type} onClick={() => { onPick(t.type); setQ(""); }} className="flex items-center gap-3 rounded-xl border border-line p-3 text-left transition hover:border-plum-500 hover:bg-lilac">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: t.color }}><t.icon size={17} /></span>
                <span className="min-w-0"><span className="block text-[14px] font-medium">{t.label}</span><span className="block truncate text-[12px] text-ink/50">{t.blurb}</span></span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </Modal>
  );
}

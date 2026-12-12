"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { APPS, COLUMNS, RECOMMENDED, type Entry } from "./catalog";
import { EntryRow } from "./EntryTile";
import { inputCls } from "@/components/ui/ui";

interface Props {
  /** adding into an existing page: only questions make sense */
  intoPage: boolean;
  onPick: (e: Entry) => void;
  onOpenApps: () => void;
  onDragState?: (dragging: boolean) => void;
}

export function ElementsTab({ intoPage, onPick, onOpenApps, onDragState }: Props) {
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();

  const columns = useMemo(() => COLUMNS.map((col) => col
    .map((cat) => ({ ...cat, entries: cat.entries.filter((e) => (!intoPage || e.action.kind === "field" || e.action.kind === "soon") && (!needle || e.label.toLowerCase().includes(needle))) }))
    .filter((cat) => cat.entries.length)), [intoPage, needle]);
  const empty = columns.every((c) => c.length === 0);

  return (
    <div className="grid gap-6 md:grid-cols-[230px_1fr]">
      <aside className="space-y-6">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40" />
          <input autoFocus className={`${inputCls} pl-9`} placeholder="Search form elements" aria-label="Search form elements" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!needle && (
          <>
            <div>
              <h3 className="mb-1.5 px-2 text-[13px] font-semibold">Recommended</h3>
              {RECOMMENDED.map((e) => <EntryRow key={e.id} e={e} onPick={onPick} onDragState={onDragState} />)}
            </div>
            <div>
              <h3 className="mb-1.5 px-2 text-[13px] font-semibold">Connect to apps</h3>
              {APPS.map((a) => (
                <button key={a.id} onClick={onOpenApps} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[14px] hover:bg-lilac">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[13px] font-bold text-white" style={{ background: a.color }}>{a.label[0]}</span>{a.label}
                </button>
              ))}
              <button onClick={onOpenApps} className="mt-1 w-full rounded-lg px-2 py-1.5 text-left text-[14px] text-plum-600 hover:bg-lilac">Browse all apps</button>
            </div>
          </>
        )}
      </aside>
      <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {empty && <p className="col-span-full py-10 text-center text-ink/50">No elements match “{q}”.</p>}
        {columns.map((col, i) => (
          <div key={i} className="space-y-6">
            {col.map((cat) => (
              <section key={cat.title}>
                <h3 className="mb-1.5 px-2 text-[13px] font-semibold">{cat.title}</h3>
                {cat.entries.map((e) => <EntryRow key={e.id} e={e} onPick={onPick} onDragState={onDragState} />)}
              </section>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

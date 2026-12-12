"use client";

import { useState } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Link from "next/link";
import { ArrowRight, Copy, GripVertical, Lightbulb, MoreHorizontal, Plus, SplitSquareVertical, Trash2 } from "lucide-react";
import type { Field, Form } from "@/lib/types";
import { TYPE_BY_ID } from "@/lib/questionTypes";
import { fieldNumber, plain } from "@/lib/logic";
import { cn } from "@/components/ui/ui";
import { uid } from "@/lib/id";
import { getDragEntry, hasDragEntry, type DragEntry } from "@/lib/dragEntry";

export type Sel = { kind: "welcome" } | { kind: "field"; id: string } | { kind: "ending"; id: string };

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  onAdd: () => void;
  /** an element from the Add content picker was dropped; `beforeFieldId` is the question it landed on (null = end) */
  onDropEntry: (entry: DragEntry, beforeFieldId: string | null) => void;
}

function Row({ f, form, sel, setSel, update }: { f: Field; form: Form; sel: Sel; setSel: (s: Sel) => void; update: Props["update"] }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: f.id });
  const [menu, setMenu] = useState(false);
  const meta = TYPE_BY_ID[f.type];
  const active = sel.kind === "field" && sel.id === f.id;
  const page = form.pages.find((p) => p.fields.some((x) => x.id === f.id))!;

  const remove = () =>
    update((fm) => {
      const p = fm.pages.find((x) => x.fields.some((y) => y.id === f.id));
      if (!p) return;
      p.fields = p.fields.filter((y) => y.id !== f.id);
      if (!p.fields.length) {
        if (fm.pages.length === 1) { p.fields = [{ ...f, id: uid("f"), title: "Your question here", type: "short_text" }]; return; }
        fm.pages = fm.pages.filter((x) => x !== p);
        fm.logic = fm.logic.filter((l) => l.pageId !== p.id);
      }
    });
  const duplicate = () =>
    update((fm) => {
      const p = fm.pages.find((x) => x.fields.some((y) => y.id === f.id))!;
      const copy = structuredClone(f);
      copy.id = uid("f");
      copy.choices?.forEach((c) => (c.id = f.type === "yes_no" ? c.id : uid("c")));
      fm.pages.splice(fm.pages.indexOf(p) + 1, 0, { id: uid("p"), fields: [copy] });
      setSel({ kind: "field", id: copy.id });
    });
  const split = () =>
    update((fm) => {
      const p = fm.pages.find((x) => x.fields.some((y) => y.id === f.id))!;
      if (p.fields.length < 2) return;
      p.fields = p.fields.filter((y) => y.id !== f.id);
      fm.pages.splice(fm.pages.indexOf(p) + 1, 0, { id: uid("p"), fields: [f] });
    });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className={cn("group relative flex items-center gap-1 rounded-xl border bg-surface px-2 py-3 transition-colors", active ? "border-plum-500 ring-1 ring-plum-500/40" : "border-line hover:border-plum-400/60")}
    >
      <button {...attributes} {...listeners} aria-label={`Drag ${f.title}`} className="cursor-grab touch-none rounded p-0.5 text-ink/30 hover:text-ink/70 active:cursor-grabbing">
        <GripVertical size={14} />
      </button>
      <button onClick={() => setSel({ kind: "field", id: f.id })} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Edit question: ${f.title}`}>
        <span className="flex shrink-0 items-center gap-2.5 rounded-lg bg-lilac-border/70 px-2.5 py-1.5 text-ink" title={meta.label}>
          <meta.icon size={17} style={{ color: meta.color }} />
          <span className="min-w-[10px] text-[15px] font-medium">{f.type === "statement" ? "–" : fieldNumber(form, f.id)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[15px] leading-snug text-ink/65">{plain(f.title) || "Untitled"}</span>
          {form.logic.some((l) => l.pageId === page.id) && page.fields[page.fields.length - 1].id === f.id && (
            <span className="text-[11px] text-plum-600">has logic</span>
          )}
        </span>
      </button>
      <button aria-label="Question menu" onClick={() => setMenu((v) => !v)} className="rounded p-1 text-ink/40 opacity-0 hover:bg-surface group-hover:opacity-100 focus:opacity-100"><MoreHorizontal size={15} /></button>
      {menu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
          <div className="absolute right-0 top-9 z-40 w-44 overflow-hidden rounded-lg bg-surface py-1 text-[13px] shadow-xl ring-1 ring-black/5" onClick={() => setMenu(false)}>
            <button onClick={duplicate} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={13} /> Duplicate</button>
            {page.fields.length > 1 && <button onClick={split} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><SplitSquareVertical size={13} /> Move to own page</button>}
            <button onClick={remove} className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50"><Trash2 size={13} /> Delete</button>
          </div>
        </>
      )}
    </div>
  );
}

export function Outline({ form, sel, setSel, update, onAdd, onDropEntry }: Props) {
  const [dropAt, setDropAt] = useState<string | null | undefined>(undefined); // undefined = not hovering a drop
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const ids = form.pages.flatMap((p) => p.fields.map((f) => f.id));

  const onDragEnd = ({ active, over, delta }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const a = String(active.id), b = String(over.id);
    update((fm) => {
      const sp = fm.pages.find((p) => p.fields.some((f) => f.id === a))!;
      const tp = fm.pages.find((p) => p.fields.some((f) => f.id === b))!;
      const field = sp.fields.find((f) => f.id === a)!;
      const cleanup = () => {
        fm.pages = fm.pages.filter((p) => p.fields.length > 0);
        fm.logic = fm.logic.filter((l) => fm.pages.some((p) => p.id === l.pageId));
      };
      if (sp === tp) {
        const from = sp.fields.indexOf(field), to = sp.fields.findIndex((f) => f.id === b);
        sp.fields.splice(from, 1);
        sp.fields.splice(to, 0, field);
        return;
      }
      if (delta.x > 40) {
        // drag right = group onto the same page
        sp.fields = sp.fields.filter((f) => f.id !== a);
        tp.fields.splice(tp.fields.findIndex((f) => f.id === b) + 1, 0, field);
        cleanup();
        return;
      }
      const si = fm.pages.indexOf(sp), ti = fm.pages.indexOf(tp);
      if (sp.fields.length === 1) {
        // move the whole page
        fm.pages.splice(si, 1);
        fm.pages.splice(ti, 0, sp);
      } else {
        sp.fields = sp.fields.filter((f) => f.id !== a);
        fm.pages.splice(si < ti ? ti + 1 : ti, 0, { id: uid("p"), fields: [field] });
      }
      cleanup();
    });
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-2xl border border-line bg-surface" aria-label="Form outline">
      <h2 className="px-5 pb-2 pt-5 text-[17px] font-semibold">Pages</h2>
      <div
        className="min-h-0 flex-1 overflow-y-auto p-3"
        onDragOver={(e) => { if (hasDragEntry(e.dataTransfer)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } }}
        onDrop={(e) => {
          const entry = getDragEntry(e.dataTransfer);
          if (!entry) return;
          e.preventDefault();
          onDropEntry(entry, dropAt ?? null);
          setDropAt(undefined);
        }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropAt(undefined); }}
      >
        <button
          onClick={() => update((f) => { f.welcome.enabled = true; setSel({ kind: "welcome" }); })}
          className={cn("mb-2 flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-[13px]",
            sel.kind === "welcome" ? "border-plum-500 bg-lilac" : "border-dashed border-line hover:bg-lilac/60")}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-ink/80 text-white">👋</span>
          <span className="flex-1">{form.welcome.enabled ? plain(form.welcome.title) : "Add welcome screen"}</span>
          {form.welcome.enabled && (
            <span role="button" tabIndex={0} aria-label="Remove welcome screen" className="text-ink/40 hover:text-red-600"
              onClick={(e) => { e.stopPropagation(); update((f) => { f.welcome.enabled = false; }); setSel({ kind: "field", id: form.pages[0].fields[0].id }); }}>
              <Trash2 size={13} />
            </span>
          )}
        </button>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {form.pages.map((p) => (
                <div key={p.id}
                  onDragOver={(e) => { if (hasDragEntry(e.dataTransfer)) { e.preventDefault(); setDropAt(p.fields[0].id); } }}
                  className={cn("rounded-xl", p.fields.length > 1 && "border-l-4 border-plum-400/60 bg-lilac/40 pl-1", dropAt === p.fields[0].id && "shadow-[0_-3px_0_0_var(--color-plum-500)]")}>
                  {p.fields.length > 1 && <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wide text-plum-600">Same page</p>}
                  {p.fields.map((f) => <Row key={f.id} f={f} form={form} sel={sel} setSel={setSel} update={update} />)}
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>

        <div onDragOver={(e) => { if (hasDragEntry(e.dataTransfer)) { e.preventDefault(); setDropAt(null); } }}
          className={cn("mt-2 rounded-lg border-2 border-transparent text-center text-[12px] text-plum-600 transition", dropAt === null && "border-dashed border-plum-500 py-3")}>
          {dropAt === null ? "Drop here to add at the end" : ""}
        </div>
        <button onClick={onAdd} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-plum-500/60 py-2.5 text-[14px] font-medium text-plum-600 hover:bg-lilac">
          <Plus size={16} /> Add content
        </button>

      </div>
      <Link href={`/forms/${form.id}/workflow`} className="mx-3 mb-3 flex items-center justify-between gap-3 rounded-xl border border-dashed border-line px-4 py-3.5 hover:bg-lilac/50">
        <span className="flex items-center gap-3 text-[15px] font-semibold leading-snug"><Lightbulb size={20} className="shrink-0" /> Personalize with branching</span>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface"><ArrowRight size={17} /></span>
      </Link>
    </section>
  );
}

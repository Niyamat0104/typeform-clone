"use client";

import { useState } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, MoreHorizontal, Plus, SplitSquareVertical, Trash2 } from "lucide-react";
import type { Field, Form } from "@/lib/types";
import { TYPE_BY_ID } from "@/lib/questionTypes";
import { fieldNumber, plain } from "@/lib/logic";
import { cn } from "@/components/ui/ui";
import { uid } from "@/lib/id";

export type Sel = { kind: "welcome" } | { kind: "field"; id: string } | { kind: "ending"; id: string };

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  onAdd: () => void;
  onAddEnding: (redirect: boolean) => void;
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
      className={cn("group relative flex items-center gap-1.5 rounded-lg border px-1.5 py-2", active ? "border-plum-500 bg-lilac" : "border-transparent hover:bg-lilac/60")}
    >
      <button {...attributes} {...listeners} aria-label={`Drag ${f.title}`} className="cursor-grab touch-none rounded p-0.5 text-ink/30 hover:text-ink/70 active:cursor-grabbing">
        <GripVertical size={15} />
      </button>
      <button onClick={() => setSel({ kind: "field", id: f.id })} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Edit question: ${f.title}`}>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-white" style={{ background: meta.color }}><meta.icon size={14} /></span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium">
            <span className="mr-1.5 text-ink/40">{f.type === "statement" ? "–" : fieldNumber(form, f.id)}</span>{plain(f.title) || "Untitled"}
          </span>
          {form.logic.some((l) => l.pageId === page.id) && page.fields[page.fields.length - 1].id === f.id && (
            <span className="text-[11px] text-plum-600">has logic</span>
          )}
        </span>
      </button>
      <button aria-label="Question menu" onClick={() => setMenu((v) => !v)} className="rounded p-1 text-ink/40 opacity-0 hover:bg-white group-hover:opacity-100 focus:opacity-100"><MoreHorizontal size={15} /></button>
      {menu && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
          <div className="absolute right-0 top-9 z-40 w-44 overflow-hidden rounded-lg bg-white py-1 text-[13px] shadow-xl ring-1 ring-black/5" onClick={() => setMenu(false)}>
            <button onClick={duplicate} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><Copy size={13} /> Duplicate</button>
            {page.fields.length > 1 && <button onClick={split} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-lilac"><SplitSquareVertical size={13} /> Move to own page</button>}
            <button onClick={remove} className="flex w-full items-center gap-2 px-3 py-2 text-red-600 hover:bg-red-50"><Trash2 size={13} /> Delete</button>
          </div>
        </>
      )}
    </div>
  );
}

export function Outline({ form, sel, setSel, update, onAdd, onAddEnding }: Props) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const [endMenu, setEndMenu] = useState(false);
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
    <aside className="flex w-full shrink-0 flex-col border-r border-line bg-white md:w-[300px]" aria-label="Form outline">
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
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
            <div className="space-y-1.5">
              {form.pages.map((p) => (
                <div key={p.id} className={cn("rounded-xl", p.fields.length > 1 && "border-l-4 border-plum-400/60 bg-lilac/40 pl-1")}>
                  {p.fields.length > 1 && <p className="px-2 pt-1 text-[10px] font-semibold uppercase tracking-wide text-plum-600">Same page</p>}
                  {p.fields.map((f) => <Row key={f.id} f={f} form={form} sel={sel} setSel={setSel} update={update} />)}
                </div>
              ))}
            </div>
          </SortableContext>
        </DndContext>
        <p className="mt-2 px-1 text-[11px] text-ink/40">Tip: drag a question to the right onto another to put both on one page.</p>

        <button onClick={onAdd} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-plum-500/60 py-2.5 text-[14px] font-medium text-plum-600 hover:bg-lilac">
          <Plus size={16} /> Add content
        </button>

        <div className="mt-6">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">Endings</h3>
            <div className="relative">
              <button onClick={() => setEndMenu((v) => !v)} aria-label="Add ending" className="rounded p-1 text-plum-600 hover:bg-lilac"><Plus size={15} /></button>
              {endMenu && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setEndMenu(false)} />
                  <div className="absolute right-0 z-40 w-48 overflow-hidden rounded-lg bg-white py-1 text-[13px] shadow-xl ring-1 ring-black/5" onClick={() => setEndMenu(false)}>
                    <button onClick={() => onAddEnding(false)} className="block w-full px-3 py-2 text-left hover:bg-lilac">Add ending</button>
                    <button onClick={() => onAddEnding(true)} className="block w-full px-3 py-2 text-left hover:bg-lilac">Redirect to URL</button>
                  </div>
                </>
              )}
            </div>
          </div>
          {form.endings.map((e, i) => (
            <div key={e.id} className={cn("group flex items-center gap-2 rounded-lg border px-2 py-2", sel.kind === "ending" && sel.id === e.id ? "border-plum-500 bg-lilac" : "border-transparent hover:bg-lilac/60")}>
              <button onClick={() => setSel({ kind: "ending", id: e.id })} className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Edit ending ${i + 1}`}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-[12px] text-white">{e.kind === "redirect" ? "↗" : "✓"}</span>
                <span className="truncate text-[13px]">{e.kind === "redirect" ? `Redirect: ${e.redirectUrl || "set URL"}` : plain(e.title)}</span>
              </button>
              {form.endings.length > 1 && (
                <button aria-label="Delete ending" className="text-ink/40 opacity-0 hover:text-red-600 group-hover:opacity-100"
                  onClick={() => { update((f) => { f.endings = f.endings.filter((x) => x.id !== e.id); f.logic.forEach((l) => { l.rules.forEach((r) => (r.actions = r.actions.filter((a) => a.target !== e.id))); if (l.otherwise === e.id) l.otherwise = undefined; }); }); setSel({ kind: "field", id: form.pages[0].fields[0].id }); }}>
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

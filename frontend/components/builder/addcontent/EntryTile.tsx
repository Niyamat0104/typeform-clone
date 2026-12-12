import type { Entry } from "./catalog";
import { cn } from "@/components/ui/ui";
import { setDragEntry } from "@/lib/dragEntry";

/** One pickable row: coloured icon + label. */
export function EntryRow({ e, onPick, onDragState }: { e: Entry; onPick: (e: Entry) => void; onDragState?: (dragging: boolean) => void }) {
  const disabled = e.action.kind === "soon";
  const a = e.action;
  const draggable = a.kind === "field" && !!onDragState;
  return (
    <button
      draggable={draggable}
      onDragStart={(ev) => {
        if (a.kind !== "field") return;
        setDragEntry(ev.dataTransfer, { type: a.type, checkbox: a.checkbox });
        setTimeout(() => onDragState?.(true), 0); // hide the dialog after the drag has started so the page list is reachable
      }}
      onDragEnd={() => onDragState?.(false)}
      onClick={() => !disabled && onPick(e)} disabled={disabled} aria-label={disabled ? `${e.label} (coming soon)` : e.label}
      className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-[14px]", disabled ? "cursor-not-allowed opacity-45" : "hover:bg-lilac")}>
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: e.color }}><e.icon size={16} /></span>
      <span className="min-w-0 flex-1 truncate">{e.label}</span>
      {disabled && <span className="shrink-0 rounded-full bg-ink/8 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-ink/50">Soon</span>}
    </button>
  );
}

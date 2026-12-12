import type { FieldType } from "./types";

/** Payload dragged from the Add content picker onto the page list. */
export interface DragEntry { type: FieldType; checkbox?: boolean }

const MIME = "application/x-formora-entry";

export const setDragEntry = (dt: DataTransfer, e: DragEntry) => {
  dt.setData(MIME, JSON.stringify(e));
  dt.effectAllowed = "copy";
};
export const hasDragEntry = (dt: DataTransfer) => Array.from(dt.types).includes(MIME);
export const getDragEntry = (dt: DataTransfer): DragEntry | null => {
  try { return JSON.parse(dt.getData(MIME)) as DragEntry; } catch { return null; }
};

"use client";

import { useEffect } from "react";
import { AlertCircle, X } from "lucide-react";
import { useStore } from "@/lib/store";

/** Small “Saving…/Saved” label for the builder header. */
export function SaveIndicator() {
  const pending = useStore((s) => s.pending);
  return (
    <span className="hidden text-[12px] text-ink/45 md:inline" aria-live="polite">
      {pending > 0 ? "Saving…" : "All changes saved"}
    </span>
  );
}

/** Shows the last problem talking to the server, and also warns before leaving with unsaved edits. */
export function SyncToast() {
  const err = useStore((s) => s.syncError);
  const clear = useStore((s) => s.clearSyncError);
  const pending = useStore((s) => s.pending);

  useEffect(() => {
    if (!err) return;
    const t = setTimeout(clear, 8000);
    return () => clearTimeout(t);
  }, [err, clear]);

  useEffect(() => {
    if (pending === 0) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [pending]);

  if (!err) return null;
  return (
    <div role="alert" className="fixed bottom-4 left-1/2 z-[70] flex max-w-md -translate-x-1/2 items-start gap-2 rounded-xl bg-red-600 px-4 py-3 text-[14px] text-white shadow-xl">
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span className="flex-1">{err}</span>
      <button onClick={clear} aria-label="Dismiss" className="shrink-0 opacity-80 hover:opacity-100"><X size={16} /></button>
    </div>
  );
}

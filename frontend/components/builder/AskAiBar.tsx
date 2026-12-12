"use client";

import { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import type { Form } from "@/lib/types";
import { useAiEdit } from "./useAiEdit";

/** One-line AI helper pinned to the bottom of the left rail. */
export function AskAiBar({ form, update }: { form: Form; update: (fn: (f: Form) => void) => void }) {
  const run = useAiEdit(form, update);
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const send = () => {
    if (!text.trim()) return;
    setReply(run(text));
    setText("");
  };
  return (
    <div className="shrink-0 rounded-2xl border border-line bg-surface p-2.5">
      {reply && <p role="status" className="mb-2 rounded-lg bg-lilac px-3 py-2 text-[12px] text-ink/70">{reply}</p>}
      <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 focus-within:border-plum-500">
        <Sparkles size={15} className="shrink-0 text-plum-600" />
        <input aria-label="Ask AI" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Ask Formora AI" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-ink/40" />
        <button onClick={send} disabled={!text.trim()} aria-label="Send to AI" className="rounded-lg bg-plum-600 p-1.5 text-white disabled:opacity-40"><ArrowUp size={14} /></button>
      </div>
    </div>
  );
}

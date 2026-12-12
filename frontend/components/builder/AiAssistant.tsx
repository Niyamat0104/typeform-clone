"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Sparkles, X } from "lucide-react";
import type { Form } from "@/lib/types";
import { refineForm } from "@/lib/ai";
import { cn } from "@/components/ui/ui";

export function AiAssistant({ form, update, onClose }: { form: Form; update: (fn: (f: Form) => void) => void; onClose: () => void }) {
  const [msgs, setMsgs] = useState<{ role: "user" | "ai"; text: string }[]>([
    { role: "ai", text: "Hi! I can add or remove questions, add endings, make everything optional or required, or shorten the form. What would you like to do?" },
  ]);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const send = (t: string) => {
    if (!t.trim()) return;
    const { form: next, message } = refineForm(form, t);
    if (next !== form) update((f) => { Object.assign(f, { pages: next.pages, endings: next.endings, logic: next.logic }); });
    setMsgs((m) => [...m, { role: "user", text: t }, { role: "ai", text: message }]);
    setText("");
  };

  return (
    <aside className="flex min-h-0 w-full flex-1 flex-col rounded-2xl border border-line bg-surface" aria-label="AI assistant">
      <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold"><Sparkles size={16} className="text-plum-600" /> AI assistant</h2>
        <button onClick={onClose} aria-label="Close assistant" className="rounded p-1 hover:bg-lilac"><X size={16} /></button>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => <div key={i} className={cn("max-w-[92%] rounded-2xl px-3.5 py-2 text-[14px]", m.role === "user" ? "ml-auto bg-plum-600 text-white" : "bg-lilac")}>{m.text}</div>)}
        <div className="flex flex-wrap gap-1.5">
          {["Add a question about budget", "Make it shorter", "Make all questions optional", "Add an ending"].map((s) => (
            <button key={s} onClick={() => send(s)} className="rounded-full border border-line px-3 py-1 text-[12px] hover:bg-lilac">{s}</button>
          ))}
        </div>
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3">
        <div className="flex items-center gap-2 rounded-xl border border-line px-3 py-2 focus-within:border-plum-500">
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send(text)} placeholder="Ask the assistant…" className="flex-1 bg-transparent text-[14px] outline-none" aria-label="Ask the assistant" />
          <button onClick={() => send(text)} aria-label="Send" className="rounded-lg bg-plum-600 p-1.5 text-white"><ArrowUp size={16} /></button>
        </div>
      </div>
    </aside>
  );
}

"use client";

import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button, inputCls } from "@/components/ui/ui";

const IDEAS = ["Add a question about budget", "Add a phone number question", "Add an NPS question", "Add an ending"];

export function AiTab({ run }: { run: (text: string) => string }) {
  const [text, setText] = useState("");
  const [reply, setReply] = useState("");
  const go = (t: string) => { if (t.trim()) { setReply(run(t)); setText(""); } };
  return (
    <div className="mx-auto max-w-2xl">
      <h3 className="flex items-center gap-2 text-[16px] font-semibold"><Sparkles size={16} className="text-plum-600" /> Create with AI</h3>
      <p className="mt-1 text-[14px] text-ink/60">Describe what to add or change in plain words.</p>
      <textarea aria-label="Describe what to add" rows={4} className={`${inputCls} mt-4`} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Add a question about budget" />
      <div className="mt-3 flex flex-wrap gap-1.5">
        {IDEAS.map((s) => <button key={s} onClick={() => go(s)} className="rounded-full border border-line px-3 py-1 text-[12px] hover:bg-lilac">{s}</button>)}
      </div>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p role="status" className="text-[13px] text-ink/60">{reply}</p>
        <Button disabled={!text.trim()} onClick={() => go(text)}>Generate</Button>
      </div>
    </div>
  );
}

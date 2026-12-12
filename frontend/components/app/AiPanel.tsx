"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowUp, ChevronsLeft, Sparkles } from "lucide-react";
import { cn } from "@/components/ui/ui";

/** Left-hand assistant panel of the workspace, like Typeform's AI panel. Starts a form from a goal. */
export function AiPanel({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const go = (t: string) => router.push(t.trim() ? `/forms/create?prompt=${encodeURIComponent(t.trim())}` : "/forms/create");
  return (
    <aside aria-label="Askly AI" className="sticky top-3 mb-3 ml-3 mt-3 hidden h-[calc(100vh-1.5rem)] w-[360px] shrink-0 flex-col rounded-2xl border border-line bg-paper 2xl:flex">
      <div className="flex items-center justify-between px-5 pt-5">
        <span className="flex items-center gap-2 text-[15px]"><Sparkles size={17} className="text-plum-600" /> Askly AI</span>
        <button onClick={onClose} aria-label="Collapse AI panel" className="rounded-lg p-1.5 text-ink/60 hover:bg-lilac"><ChevronsLeft size={17} /></button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-lilac text-plum-600"><Sparkles size={26} /></span>
        <h2 className="mt-6 text-[24px] leading-tight">What do you want to achieve?</h2>
        <p className="mt-3 text-[14px] leading-relaxed text-ink/60">Tell Askly AI your business goal. It can help you build forms, manage contacts, and create automations to get you there.</p>
        <button onClick={() => go("")} className="mt-6 rounded-xl border border-line bg-surface px-5 py-2.5 text-[15px] hover:bg-lilac">Help me get started</button>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); go(text); }} className="m-4 rounded-2xl border border-line bg-surface p-3 focus-within:border-plum-500">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="Ask Askly AI" aria-label="Ask Askly AI to create a form"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(text); } }}
          className="w-full resize-none bg-transparent text-[15px] outline-none placeholder:text-ink/50" />
        <div className="flex justify-end">
          <button aria-label="Create with AI" className={cn("rounded-lg p-1.5", text.trim() ? "bg-plum-600 text-white" : "bg-lilac text-plum-600")}><ArrowUp size={15} /></button>
        </div>
      </form>
    </aside>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, Plus } from "lucide-react";
import { useStore } from "@/lib/store";
import { generateForm } from "@/lib/ai";
import { newForm } from "@/lib/formFactory";
import { cn } from "@/components/ui/ui";

/** Start screen for a new form: describe it for the AI, or start from scratch. */
function Start() {
  const router = useRouter();
  const preset = useSearchParams().get("prompt") ?? "";
  const ws = useStore((s) => s.activeWorkspaceId);
  const addForm = useStore((s) => s.addForm);
  const createBlankForm = useStore((s) => s.createBlankForm);
  const [prompt, setPrompt] = useState(preset.slice(0, 2000));
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<{ stop: () => void } | null>(null);

  const speechOk = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  const toggleMic = () => {
    if (listening) return recRef.current?.stop();
    const W = window as unknown as Record<string, new () => { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; start: () => void; stop: () => void }>;
    const Rec = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    const r = new Rec();
    r.lang = "en-US"; r.interimResults = false;
    r.onresult = (e) => setPrompt((p) => (p ? p + " " : "") + Array.from(e.results).map((x) => x[0].transcript).join(" "));
    r.onend = () => setListening(false);
    recRef.current = r; setListening(true); r.start();
  };

  const submit = () => {
    const text = prompt.trim();
    if (!text || busy) return;
    setBusy(true);
    const { form } = generateForm(newForm(ws), text);
    addForm(form);
    router.push(`/forms/${form.id}/create`);
  };
  const scratch = () => { const id = createBlankForm(); router.push(`/forms/${id}/create`); };

  return (
    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl bg-paper px-4 py-16">
      <p className="text-[15px] text-ink/65">Formora AI</p>
      <h1 className="mt-3 text-center text-[30px] font-normal">What would you like to create?</h1>

      <div className="mt-8 w-full max-w-[560px] rounded-2xl border-2 border-lilac bg-surface p-1.5 shadow-sm focus-within:border-orchid">
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value.slice(0, 2000))} rows={4} autoFocus
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder="Explain the goal of your form." aria-label="Describe your form"
          className="w-full resize-none rounded-xl bg-transparent px-3.5 py-3 text-[15px] outline-none placeholder:text-ink/55" />
        <div className="flex items-center justify-between px-2 pb-1.5">
          <div className="flex items-center gap-1 text-ink/60">
            <button onClick={toggleMic} disabled={!speechOk} aria-label={listening ? "Stop dictation" : "Speak your prompt"} title={speechOk ? "Speak your prompt" : "Speech input isn't supported in this browser"}
              className={cn("rounded-lg p-2 disabled:opacity-30", listening ? "bg-red-100 text-red-600" : "hover:bg-lilac")}>{listening ? <MicOff size={17} /> : <Mic size={17} />}</button>
            <button onClick={scratch} aria-label="Add a blank form instead" title="Blank form" className="rounded-lg p-2 hover:bg-lilac"><Plus size={17} /></button>
          </div>
          <button onClick={submit} disabled={!prompt.trim() || busy} aria-label="Create with AI" className="rounded-lg bg-plum-600 p-2 text-white disabled:bg-lilac disabled:text-plum-600/60"><ArrowUp size={17} /></button>
        </div>
      </div>

      <div className="mt-12 w-full max-w-[560px] border-t border-line pt-10">
        <div className="flex justify-center">
          <button onClick={scratch} className="rounded-xl bg-line/50 px-10 py-3.5 text-[15px] hover:bg-line">Start from scratch</button>
        </div>
      </div>
    </div>
  );
}

export default function CreatePage() {
  return <Suspense fallback={null}><Start /></Suspense>;
}

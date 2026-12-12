"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Mic, MicOff, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { generateForm, refineForm } from "@/lib/ai";
import { plain } from "@/lib/logic";
import { describeLogic, newForm } from "@/lib/formFactory";
import { TYPE_BY_ID } from "@/lib/questionTypes";
import { FormRunner } from "@/components/respond/FormRunner";
import { Button, cn } from "@/components/ui/ui";
import type { Form } from "@/lib/types";

interface Msg { role: "user" | "ai"; text: string }

export default function CreateWithAI() {
  const router = useRouter();
  const ws = useStore((s) => s.activeWorkspaceId);
  const addForm = useStore((s) => s.addForm);
  const [prompt, setPrompt] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState<Form>();
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [tab, setTab] = useState<"questions" | "preview">("questions");
  const recRef = useRef<{ stop: () => void } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, busy]);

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

  const send = () => {
    const text = prompt.trim();
    if (!text || busy) return;
    setPrompt("");
    setMsgs((m) => [...m, { role: "user", text }]);
    setBusy(true);
    setTimeout(() => {
      if (!draft) {
        const { form, notes } = generateForm(newForm(ws), text);
        setDraft(form);
        setMsgs((m) => [...m, { role: "ai", text: `Here's a draft: “${form.title}” with ${form.pages.length} questions and ${form.endings.length} ending${form.endings.length > 1 ? "s" : ""}. ${notes.join(" ")} Keep prompting to change it, or click Create form.` }]);
      } else {
        const { form, message } = refineForm(draft, text);
        setDraft(form);
        setMsgs((m) => [...m, { role: "ai", text: message }]);
      }
      setBusy(false);
    }, 700);
  };

  const create = () => {
    if (!draft) return;
    addForm(draft);
    router.push(`/forms/${draft.id}/create`);
  };

  const suggestions = ["A lead generation form for my personal training services", "A customer feedback survey for my cafe", "An event registration form for a design workshop"];

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] min-h-[560px] max-w-6xl flex-col overflow-hidden rounded-2xl border border-line bg-white md:flex-row">
      <section className="flex min-h-0 flex-col border-b border-line md:w-[400px] md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 border-b border-line px-5 py-4">
          <Sparkles size={18} className="text-plum-600" />
          <h1 className="font-semibold">Create with Askly AI</h1>
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {msgs.length === 0 && (
            <div>
              <p className="text-[15px] text-ink/70">What kind of form do you need? Describe it, or speak it with the microphone.</p>
              <div className="mt-4 flex flex-col gap-2">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => setPrompt(s)} className="rounded-xl border border-line px-3 py-2 text-left text-[14px] hover:border-plum-500 hover:bg-lilac">{s}</button>
                ))}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={cn("max-w-[92%] rounded-2xl px-4 py-2.5 text-[14px] leading-relaxed", m.role === "user" ? "ml-auto bg-plum-600 text-white" : "bg-lilac text-ink")}>{m.text}</div>
          ))}
          {busy && <div className="w-fit rounded-2xl bg-lilac px-4 py-2.5 text-[14px] text-ink/60">Drafting your form…</div>}
          <div ref={endRef} />
        </div>
        <div className="border-t border-line p-4">
          <div className="flex items-end gap-2 rounded-xl border border-line px-3 py-2 focus-within:border-plum-500 focus-within:ring-2 focus-within:ring-plum-500/20">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={draft ? "e.g. “Add a question about budget”" : "I need a lead generation form for my personal training services"}
              className="min-h-[44px] flex-1 resize-none bg-transparent text-[14px] outline-none"
              aria-label="Describe your form"
            />
            <button onClick={toggleMic} disabled={!speechOk} aria-label={listening ? "Stop dictation" : "Speak your prompt"} title={speechOk ? "Speak your prompt" : "Speech input isn't supported in this browser"}
              className={cn("rounded-lg p-2 disabled:opacity-30", listening ? "bg-red-100 text-red-600" : "text-ink/60 hover:bg-lilac")}>
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
            <button onClick={send} disabled={!prompt.trim() || busy} aria-label="Send" className="rounded-lg bg-plum-600 p-2 text-white disabled:opacity-40"><ArrowUp size={18} /></button>
          </div>
        </div>
      </section>

      <section className="flex min-h-0 flex-1 flex-col bg-paper">
        <div className="flex items-center justify-between border-b border-line bg-white px-5 py-3">
          <div className="flex gap-1">
            {(["questions", "preview"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={cn("rounded-lg px-3 py-1.5 text-[14px] capitalize", tab === t ? "bg-lilac font-medium text-plum-600" : "text-ink/60")}>{t}</button>
            ))}
          </div>
          <Button onClick={create} disabled={!draft}>Create form</Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!draft ? (
            <div className="flex h-full flex-col items-center justify-center px-8 text-center text-ink/50">
              <Sparkles size={32} className="mb-3 text-plum-500/60" />
              <p>Your form preview will appear here.</p>
            </div>
          ) : tab === "questions" ? (
            <div className="space-y-6 p-6">
              <div>
                <h2 className="text-[20px] font-semibold">{draft.title}</h2>
                {draft.welcome.enabled && <p className="mt-1 text-[14px] text-ink/60">Welcome screen: “{draft.welcome.title}”</p>}
              </div>
              <ol className="space-y-2">
                {draft.pages.map((p, i) => {
                  const f = p.fields[0]; const meta = TYPE_BY_ID[f.type];
                  return (
                    <li key={p.id} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-white" style={{ background: meta.color }}><meta.icon size={16} /></span>
                      <span className="min-w-0 flex-1 truncate text-[14px]"><span className="mr-2 text-ink/40">{i + 1}</span>{plain(f.title)}{f.required && <span className="text-plum-600"> *</span>}</span>
                      <span className="hidden text-[12px] text-ink/45 sm:inline">{meta.label}</span>
                    </li>
                  );
                })}
              </ol>
              <div>
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink/50">Endings</h3>
                <ul className="space-y-1.5">{draft.endings.map((e) => <li key={e.id} className="rounded-lg bg-white px-3 py-2 text-[14px] ring-1 ring-line">{plain(e.title)}</li>)}</ul>
              </div>
              <div>
                <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-ink/50">Recommended logic</h3>
                {describeLogic(draft).length ? (
                  <ul className="space-y-1.5">{describeLogic(draft).map((l, i) => <li key={i} className="rounded-lg bg-lilac px-3 py-2 text-[13px]">{l}</li>)}</ul>
                ) : <p className="text-[14px] text-ink/50">No logic suggested for this form.</p>}
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[520px] p-6">
              <div className="h-full overflow-hidden rounded-2xl shadow-lg"><FormRunner key={draft.pages.length + draft.title} form={draft} mode="preview" /></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

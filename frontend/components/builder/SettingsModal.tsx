"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Form } from "@/lib/types";
import { useStore } from "@/lib/store";
import { allFields } from "@/lib/logic";
import { Button, Chip, Label, Modal, Toggle, cn, inputCls } from "@/components/ui/ui";
import Link from "next/link";

const LANGS = [
  ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"], ["pt", "Português"], ["it", "Italiano"],
  ["hi", "हिन्दी"], ["ja", "日本語"], ["zh", "中文"], ["ar", "العربية"], ["nl", "Nederlands"],
] as const;

export function SettingsModal({ form, update, open, onClose, initialTab = "general" }: { form: Form; update: (fn: (f: Form) => void) => void; open: boolean; onClose: () => void; initialTab?: "general" | "translations" }) {
  const [tab, setTab] = useState<"general" | "translations">(initialTab);
  const [lang, setLang] = useState<string>(form.settings.languages[0]?.code ?? "");
  const plan = useStore((s) => s.org.plan);
  const s = form.settings;
  const paid = plan !== "free";

  const addLang = (code: string) => {
    const name = LANGS.find(([c]) => c === code)?.[1];
    if (!name) return;
    update((f) => { f.settings.languages.push({ code, name }); f.settings.translations[code] ??= {}; });
    setLang(code);
  };
  const strings: { key: string; label: string; source: string }[] = [
    { key: "welcome.title", label: "Welcome title", source: form.welcome.title },
    { key: "welcome.description", label: "Welcome description", source: form.welcome.description ?? "" },
    { key: "welcome.button", label: "Welcome button", source: form.welcome.buttonText },
    { key: "ok", label: "OK button", source: "OK" },
    ...allFields(form).flatMap((f, i) => [
      { key: `${f.id}.title`, label: `Q${i + 1} title`, source: f.title },
      ...(f.description ? [{ key: `${f.id}.description`, label: `Q${i + 1} description`, source: f.description }] : []),
      ...(f.choices ?? []).map((c, ci) => ({ key: `${f.id}.choice.${c.id}`, label: `Q${i + 1} choice ${ci + 1}`, source: c.label })),
    ]),
    ...form.endings.flatMap((e, i) => [
      { key: `ending.${e.id}.title`, label: `Ending ${i + 1} title`, source: e.title },
      ...(e.description ? [{ key: `ending.${e.id}.description`, label: `Ending ${i + 1} description`, source: e.description }] : []),
    ]),
  ].filter((x) => x.source);

  return (
    <Modal open={open} onClose={onClose} title="Form settings" width="max-w-3xl" footer={<Button onClick={onClose}>Done</Button>}>
      <div className="mb-5 flex gap-1 border-b border-line">
        {(["general", "translations"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={cn("-mb-px border-b-2 px-4 py-2 text-[14px] capitalize", tab === t ? "border-plum-600 font-medium text-plum-600" : "border-transparent text-ink/60")}>{t}</button>
        ))}
      </div>

      {tab === "general" ? (
        <div className="space-y-5">
          <Toggle label={<span className="flex items-center gap-2">Remove Askly branding {!paid && <Chip tone="amber">Paid plans</Chip>}</span>}
            hint={paid ? "Hide the “Powered by Askly” badge on your live form." : <>Available on paid plans. <Link href="/settings/organization" className="text-plum-600 underline">Upgrade</Link></>}
            checked={s.removeBranding} disabled={!paid} onChange={(v) => update((f) => { f.settings.removeBranding = v; })} />
          <Toggle label="Show progress bar" checked={s.showProgress} onChange={(v) => update((f) => { f.settings.showProgress = v; })} />
          <Toggle label="Show question numbers" checked={s.showNumbers} onChange={(v) => update((f) => { f.settings.showNumbers = v; })} />
          <div className="rounded-xl border border-line p-4">
            <Label>Schedule a close date</Label>
            <p className="mb-2 text-[13px] text-ink/55">After this date and time the form stops accepting responses.</p>
            <div className="flex flex-wrap items-center gap-2">
              <input type="datetime-local" aria-label="Close date" className={cn(inputCls, "w-auto")} value={s.closeDate ?? ""} onChange={(e) => update((f) => { f.settings.closeDate = e.target.value || undefined; f.settings.closeAt = e.target.value ? new Date(e.target.value).getTime() : undefined; })} />
              {s.closeDate && <button onClick={() => update((f) => { f.settings.closeDate = undefined; f.settings.closeAt = undefined; })} className="text-[13px] text-red-600">Clear</button>}
            </div>
            <div className="mt-3"><Label>Message when closed</Label><input className={inputCls} value={s.closedMessage} onChange={(e) => update((f) => { f.settings.closedMessage = e.target.value; })} /></div>
          </div>
          <div><Label>Notify me of new responses at</Label><input type="email" className={inputCls} placeholder="you@company.com" value={s.notifyEmail} onChange={(e) => update((f) => { f.settings.notifyEmail = e.target.value; })} />
            <p className="mt-1 text-[12px] text-ink/50">Saved with the form. Email delivery isn&apos;t wired up in this demo.</p></div>
        </div>
      ) : (
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {s.languages.map((l) => (
              <button key={l.code} onClick={() => setLang(l.code)} className={cn("flex items-center gap-1 rounded-full border px-3 py-1 text-[13px]", lang === l.code ? "border-plum-600 bg-lilac text-plum-600" : "border-line")}>
                {l.name}
                <span role="button" aria-label={`Remove ${l.name}`} onClick={(e) => { e.stopPropagation(); update((f) => { f.settings.languages = f.settings.languages.filter((x) => x.code !== l.code); delete f.settings.translations[l.code]; }); setLang(""); }}><Trash2 size={11} /></span>
              </button>
            ))}
            <select aria-label="Add language" className={cn(inputCls, "w-auto")} value="" onChange={(e) => e.target.value && addLang(e.target.value)}>
              <option value="">+ Add language</option>
              {LANGS.filter(([c]) => !s.languages.some((l) => l.code === c)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </div>
          <p className="mt-3 text-[13px] text-ink/55">Respondents get a language switcher. Type each translation below; untranslated text falls back to English. (No automatic machine translation in this demo.)</p>
          {lang && s.languages.some((l) => l.code === lang) ? (
            <div className="mt-4 divide-y divide-line rounded-xl border border-line">
              {strings.map((st) => (
                <div key={st.key} className="grid gap-2 p-3 md:grid-cols-[1fr_1.2fr] md:items-center">
                  <div><p className="text-[11px] uppercase tracking-wide text-ink/40">{st.label}</p><p className="text-[14px]">{st.source}</p></div>
                  <input className={inputCls} aria-label={`${st.label} in ${lang}`} value={s.translations[lang]?.[st.key] ?? ""} placeholder="Translation" onChange={(e) => update((f) => { (f.settings.translations[lang] ??= {})[st.key] = e.target.value; })} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-6 flex items-center gap-2 text-[14px] text-ink/50"><Plus size={14} /> Add a language to start translating.</p>
          )}
        </div>
      )}
    </Modal>
  );
}

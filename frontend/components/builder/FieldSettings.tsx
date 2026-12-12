"use client";

import { Copy, GitBranch, Trash2 } from "lucide-react";
import type { Field, FieldType, Form } from "@/lib/types";
import { CHOICE_TYPES, TYPES, TYPE_BY_ID, mkChoice } from "@/lib/questionTypes";
import { allFields } from "@/lib/logic";
import { uid } from "@/lib/id";
import { Label, Toggle as BaseToggle, cn, inputCls } from "@/components/ui/ui";
import { MediaControl } from "./MediaControl";
import type { Sel } from "./Outline";

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  openLogic: (pageId: string) => void;
}

const Toggle = (p: React.ComponentProps<typeof BaseToggle>) => <BaseToggle neutral {...p} />;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mx-5 border-b border-line py-5 last:border-b-0">
      <h3 className="mb-4 text-[16px] font-semibold text-ink">{title}</h3>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function FieldSettings({ form, sel, setSel, update, openLogic }: Props) {
  const edit = (id: string, fn: (f: Field) => void) => update((fm) => { for (const p of fm.pages) { const f = p.fields.find((x) => x.id === id); if (f) fn(f); } });

  if (sel.kind === "welcome")
    return (
      <Panel title="Welcome screen">
        <Section title="Image or video"><MediaControl media={form.welcome.media} onChange={(m) => update((f) => { f.welcome.media = m; })} /></Section>
      </Panel>
    );

  if (sel.kind === "ending") {
    const e = form.endings.find((x) => x.id === sel.id);
    if (!e) return null;
    const lastPage = form.pages[form.pages.length - 1];
    return (
      <Panel title={e.kind === "redirect" ? "Redirect" : "Ending"}>
        <Section title="Logic">
          <p className="text-[13px] text-ink/60">Choose who sees this ending with a rule on the last question or any earlier one.</p>
          <button onClick={() => openLogic(lastPage.id)} className="flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2 text-[14px] font-medium hover:bg-lilac"><GitBranch size={15} /> Logic</button>
        </Section>
        {e.kind === "ending" && <Section title="Image or video"><MediaControl media={e.media} onChange={(m) => update((f) => { const x = f.endings.find((y) => y.id === e.id)!; x.media = m; })} /></Section>}
        {form.endings.length > 1 && (
          <Section title="Danger zone">
            <button onClick={() => { update((f) => { f.endings = f.endings.filter((x) => x.id !== e.id); }); setSel({ kind: "field", id: form.pages[0].fields[0].id }); }} className="flex items-center gap-2 text-[14px] text-red-600"><Trash2 size={14} /> Delete ending</button>
          </Section>
        )}
      </Panel>
    );
  }

  const f = allFields(form).find((x) => x.id === sel.id);
  const page = form.pages.find((p) => p.fields.some((x) => x.id === sel.id));
  if (!f || !page) return null;
  const meta = TYPE_BY_ID[f.type];
  const isChoice = CHOICE_TYPES.includes(f.type);
  const set = (fn: (x: Field) => void) => edit(f.id, fn);

  const changeType = (type: FieldType) =>
    set((x) => {
      x.type = type;
      const wantsChoices = CHOICE_TYPES.includes(type);
      if (wantsChoices && type === "yes_no") x.choices = [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }];
      else if (wantsChoices && (!x.choices || x.choices.length < 2 || (x.choices[0]?.id === "yes" && type !== "yes_no"))) x.choices = [mkChoice("Choice 1"), mkChoice("Choice 2"), mkChoice("Choice 3")];
      if (!wantsChoices) x.choices = undefined;
      if (type === "rating") { x.steps = x.steps && x.steps <= 10 ? x.steps : 5; x.shape ??= "star"; }
      if (type === "opinion_scale") { x.steps = 10; x.startAtOne ??= true; }
      if (type === "contact_info") x.contactFields ??= { firstName: true, lastName: true, email: true, phone: false, company: false };
      if (type === "scheduler") x.scheduler ??= { provider: "google", url: "", durationMin: 30 };
      if (type === "file_upload") x.maxFileMb ??= 5;
      if (type === "video_audio") { x.recordMode ??= "both"; x.maxSeconds ??= 30; }
    });

  const prior = form.pages.slice(0, form.pages.indexOf(page) + 1).flatMap((p) => p.fields).filter((p) => p.id !== f.id && p.type !== "statement");
  const recallOptions = [
    ...prior.map((p) => ({ token: `{{field:${p.id}}}`, label: `Answer: ${p.title.slice(0, 30)}` })),
    ...(form.scoring ? [{ token: "{{var:score}}", label: "Variable: score" }] : []),
    ...form.variables.map((v) => ({ token: `{{var:${v.name}}}`, label: `Variable: ${v.name}` })),
    ...form.hiddenFields.map((h) => ({ token: `{{hidden:${h}}}`, label: `URL parameter: ${h}` })),
  ];

  return (
    <Panel title="Question settings">
      <Section title="Answer">
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg bg-lilac-border/70"><meta.icon size={17} style={{ color: meta.color }} /></span>
          <select aria-label="Question type" value={f.type} onChange={(e) => changeType(e.target.value as FieldType)} className={cn(inputCls, "h-12 rounded-xl pl-14 text-[16px] text-ink/70 shadow-sm")}>
          {[...new Set(TYPES.map((t) => t.group))].map((g) => (
            <optgroup key={g} label={g}>{TYPES.filter((t) => t.group === g).map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}</optgroup>
          ))}
        </select>
        </div>
        <p className="text-[12px] text-ink/50">{meta.blurb}</p>
      </Section>

      <Section title="Settings">
        {f.type !== "statement" && f.type !== "legal" && (
          <Toggle label="Required" hint="Respondents can't continue until they answer" checked={f.required} onChange={(v) => set((x) => { x.required = v; })} />
        )}
        {f.type === "legal" && <p className="text-[13px] text-ink/60">Legal questions always have to be accepted.</p>}
        {(f.type === "multiple_choice") && (
          <>
            <Toggle label="Multiple selection" hint="Let people pick more than one" checked={!!f.multiple} onChange={(v) => set((x) => { x.multiple = v; })} />
            <Toggle label="“Other” option" checked={!!f.allowOther} onChange={(v) => set((x) => { x.allowOther = v; })} />
          </>
        )}
        {(f.type === "multiple_choice" || f.type === "picture_choice" || f.type === "dropdown" || f.type === "yes_no") && (
          <Toggle label="Randomize answers" hint="Different order for every respondent" checked={!!f.randomize} onChange={(v) => set((x) => { x.randomize = v; })} />
        )}
        {f.type === "picture_choice" && <Toggle label="Multiple selection" checked={!!f.multiple} onChange={(v) => set((x) => { x.multiple = v; })} />}
        {f.type === "rating" && (
          <>
            <div><Label>Steps</Label>
              <select value={f.steps ?? 5} onChange={(e) => set((x) => { x.steps = Number(e.target.value); })} className={inputCls}>{Array.from({ length: 8 }, (_, i) => i + 3).map((n) => <option key={n}>{n}</option>)}</select></div>
            <div><Label>Shape</Label>
              <div className="flex gap-2">{(["star", "heart", "thumb"] as const).map((s) => (
                <button key={s} onClick={() => set((x) => { x.shape = s; })} className={cn("flex-1 rounded-lg border py-1.5 text-[13px] capitalize", f.shape === s ? "border-plum-600 bg-lilac" : "border-line")}>{s}</button>
              ))}</div></div>
          </>
        )}
        {f.type === "opinion_scale" && (
          <>
            <div><Label>Steps</Label>
              <select value={f.steps ?? 10} onChange={(e) => set((x) => { x.steps = Number(e.target.value); })} className={inputCls}>{Array.from({ length: 9 }, (_, i) => i + 3).map((n) => <option key={n}>{n}</option>)}</select></div>
            <Toggle label="Start at 1" hint="Otherwise starts at 0" checked={f.startAtOne !== false} onChange={(v) => set((x) => { x.startAtOne = v; })} />
          </>
        )}
        {["short_text", "long_text", "email", "phone", "website", "number"].includes(f.type) && (
          <div><Label>Placeholder</Label><input className={inputCls} value={f.placeholder ?? ""} onChange={(e) => set((x) => { x.placeholder = e.target.value; })} placeholder="Type your answer here…" /></div>
        )}
        {(f.type === "short_text" || f.type === "long_text") && (
          <div><Label>Max characters</Label><input type="number" min={1} className={inputCls} value={f.maxLength ?? ""} onChange={(e) => set((x) => { x.maxLength = e.target.value ? Number(e.target.value) : undefined; })} placeholder="No limit" /></div>
        )}
        {f.type === "number" && (
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Min</Label><input type="number" className={inputCls} value={f.min ?? ""} onChange={(e) => set((x) => { x.min = e.target.value === "" ? undefined : Number(e.target.value); })} /></div>
            <div><Label>Max</Label><input type="number" className={inputCls} value={f.max ?? ""} onChange={(e) => set((x) => { x.max = e.target.value === "" ? undefined : Number(e.target.value); })} /></div>
          </div>
        )}
        {f.type === "contact_info" && (
          <div className="space-y-2">
            {([["firstName", "First name"], ["lastName", "Last name"], ["email", "Email"], ["phone", "Phone number"], ["company", "Company"]] as const).map(([k, label]) => (
              <Toggle key={k} label={label} checked={!!f.contactFields?.[k]} onChange={(v) => set((x) => { x.contactFields = { ...(x.contactFields ?? {}), [k]: v }; })} />
            ))}
          </div>
        )}
        {f.type === "video_audio" && (
          <>
            <div><Label>Respondents can record</Label>
              <select className={inputCls} value={f.recordMode ?? "both"} onChange={(e) => set((x) => { x.recordMode = e.target.value as Field["recordMode"]; })}>
                <option value="both">Video or audio</option><option value="video">Video only</option><option value="audio">Audio only</option>
              </select></div>
            <div><Label>Maximum length (seconds)</Label><input type="number" min={5} max={60} className={inputCls} value={f.maxSeconds ?? 30} onChange={(e) => set((x) => { x.maxSeconds = Math.min(60, Math.max(5, Number(e.target.value) || 30)); })} /></div>
          </>
        )}
        {f.type === "scheduler" && f.scheduler && (
          <>
            <div><Label>Provider</Label>
              <div className="flex gap-2">{(["google", "calendly"] as const).map((p) => (
                <button key={p} onClick={() => set((x) => { x.scheduler!.provider = p; })} className={cn("flex-1 rounded-lg border py-1.5 text-[13px]", f.scheduler!.provider === p ? "border-plum-600 bg-lilac" : "border-line")}>{p === "google" ? "Google Calendar" : "Calendly"}</button>
              ))}</div></div>
            {f.scheduler.provider === "calendly" && <div><Label>Calendly link</Label><input className={inputCls} placeholder="https://calendly.com/you/30min" value={f.scheduler.url} onChange={(e) => set((x) => { x.scheduler!.url = e.target.value; })} /></div>}
            <div><Label>Meeting length (min)</Label><input type="number" className={inputCls} value={f.scheduler.durationMin} onChange={(e) => set((x) => { x.scheduler!.durationMin = Number(e.target.value) || 30; })} /></div>
          </>
        )}
        {f.type === "file_upload" && <div><Label>Max file size (MB)</Label><input type="number" min={1} max={50} className={inputCls} value={f.maxFileMb ?? 5} onChange={(e) => set((x) => { x.maxFileMb = Number(e.target.value) || 5; })} /></div>}
        {f.type === "statement" && <div><Label>Button text</Label><input className={inputCls} value={f.buttonText ?? ""} onChange={(e) => set((x) => { x.buttonText = e.target.value; })} /></div>}
      </Section>

      {recallOptions.length > 0 && (
        <Section title="Recall information">
          <select aria-label="Insert recalled value" className={inputCls} value="" onChange={(e) => e.target.value && set((x) => { x.title = `${x.title} ${e.target.value}`.trim(); })}>
            <option value="">Insert into question text…</option>
            {recallOptions.map((o) => <option key={o.token} value={o.token}>{o.label}</option>)}
          </select>
        </Section>
      )}

      <Section title="Image or video">
        <MediaControl media={f.media} onChange={(m) => set((x) => { x.media = m; })} />
        {page.fields.length > 1 && f.media && f.media.layout !== "stack" && <p className="text-[12px] text-amber-700">Only the “stack” layout is used when several questions share a page.</p>}
      </Section>

      <Section title="Actions">
        <button onClick={() => openLogic(page.id)} className="flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2 text-[14px] font-medium hover:bg-lilac"><GitBranch size={15} /> Logic</button>
        <button
          onClick={() => update((fm) => {
            const p = fm.pages.find((x) => x.fields.some((y) => y.id === f.id))!;
            const copy = structuredClone(f); copy.id = uid("f"); if (copy.type !== "yes_no") copy.choices?.forEach((c) => (c.id = uid("c")));
            fm.pages.splice(fm.pages.indexOf(p) + 1, 0, { id: uid("p"), fields: [copy] });
            setSel({ kind: "field", id: copy.id });
          })}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2 text-[14px] hover:bg-lilac"><Copy size={14} /> Duplicate</button>
        {isChoice && f.type !== "yes_no" && (
          <p className="text-[12px] text-ink/50">Scoring points per choice live in the Workflow tab.</p>
        )}
      </Section>
    </Panel>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <aside className="flex min-h-0 w-full flex-1 flex-col overflow-y-auto rounded-2xl bg-ink/[0.035] pb-2" aria-label={title}>
      {children}
    </aside>
  );
}

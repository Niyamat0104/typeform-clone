"use client";

import { useEffect, useRef } from "react";
import { Plus, X } from "lucide-react";
import type { Choice, Field, Form, Media } from "@/lib/types";
import { RADIUS_PX } from "@/lib/themes";
import { fieldNumber } from "@/lib/logic";
import { uid } from "@/lib/id";
import { cn } from "@/components/ui/ui";
import type { Sel } from "./Outline";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function Auto({ value, onChange, className, style, placeholder, label }: {
  value: string; onChange: (v: string) => void; className?: string; style?: React.CSSProperties; placeholder?: string; label: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    ref.current.style.height = "0px";
    ref.current.style.height = ref.current.scrollHeight + "px";
  }, [value]);
  return (
    <textarea ref={ref} rows={1} aria-label={label} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
      className={cn("w-full resize-none overflow-hidden bg-transparent outline-none placeholder:opacity-40 focus:bg-surface/5", className)} style={style} />
  );
}

function MediaPreview({ m, mobile }: { m: Media; mobile: boolean }) {
  return (
    <div className={cn("overflow-hidden rounded-lg", !mobile && (m.layout === "split-left" || m.layout === "split-right") ? "h-full" : "mb-4 max-h-44")}>
      {m.kind === "video" ? <div className="flex aspect-video items-center justify-center bg-black/60 text-white">▶ Video</div> : <img src={m.src} alt="" className="h-full w-full object-cover" />}
    </div>
  );
}

interface Props {
  form: Form;
  sel: Sel;
  setSel: (s: Sel) => void;
  update: (fn: (f: Form) => void) => void;
  device: "desktop" | "mobile";
  onAddToPage: (pageId: string) => void;
}

export function Canvas({ form, sel, setSel, update, device, onAddToPage }: Props) {
  const t = form.theme;
  const mobile = device === "mobile";
  const answerStyle = { color: t.answer, borderColor: t.answer };
  const radius = t.radius === "full" ? "10px" : RADIUS_PX[t.radius];

  const editField = (id: string, fn: (f: Field) => void) =>
    update((fm) => { for (const p of fm.pages) { const f = p.fields.find((x) => x.id === id); if (f) fn(f); } });

  const page = sel.kind === "field" ? form.pages.find((p) => p.fields.some((f) => f.id === sel.id)) : undefined;
  const ending = sel.kind === "ending" ? form.endings.find((e) => e.id === sel.id) : undefined;
  const media = sel.kind === "welcome" ? form.welcome.media : ending ? ending.media : page?.fields.length === 1 ? page.fields[0].media : undefined;
  const side = !mobile && media && (media.layout === "split-left" || media.layout === "split-right") ? media.layout : undefined;

  const okButton = (text: string) => (
    <span className="inline-flex items-center gap-2 px-5 py-2 text-[18px] font-medium" style={{ background: t.button, color: t.buttonText, borderRadius: RADIUS_PX[t.radius] }}>{text} ✓</span>
  );

  const renderInput = (f: Field) => {
    const mutC = (fn: (cs: Choice[]) => void) => editField(f.id, (x) => { x.choices ??= []; fn(x.choices); });
    switch (f.type) {
      case "multiple_choice":
      case "dropdown":
      case "ranking":
      case "picture_choice":
      case "yes_no": {
        const pic = f.type === "picture_choice";
        return (
          <div className={pic ? "grid grid-cols-2 gap-3" : "flex max-w-md flex-col gap-2"}>
            {(f.choices ?? []).map((c, i) => (
              <div key={c.id} className={cn("group/c flex items-center gap-2 border px-2.5 py-2", pic && "flex-col items-stretch")} style={{ ...answerStyle, background: `${t.answer}14`, borderRadius: radius }}>
                {pic && (
                  <label className="flex aspect-[4/3] cursor-pointer items-center justify-center overflow-hidden rounded bg-black/10 text-[12px] opacity-80">
                    {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : "＋ Add image"}
                    <input type="file" accept="image/*" className="sr-only" onChange={(e) => {
                      const file = e.target.files?.[0]; if (!file || file.size > 800 * 1024) return;
                      const r = new FileReader(); r.onload = () => mutC((cs) => { cs[i].image = String(r.result); }); r.readAsDataURL(file);
                    }} />
                  </label>
                )}
                <div className="flex items-center gap-2">
                  <span className="flex h-6 min-w-6 items-center justify-center rounded border text-[11px] font-semibold" style={{ borderColor: t.answer }}>{f.type === "ranking" ? i + 1 : letters[i]}</span>
                  <input aria-label={`Choice ${i + 1}`} value={c.label} readOnly={f.type === "yes_no"} onChange={(e) => mutC((cs) => { cs[i].label = e.target.value; })}
                    className="min-w-0 flex-1 bg-transparent text-[17px] outline-none" />
                  {f.type !== "yes_no" && (f.choices?.length ?? 0) > 1 && (
                    <button aria-label="Remove choice" onClick={() => mutC((cs) => { cs.splice(i, 1); })} className="opacity-0 group-hover/c:opacity-70"><X size={14} /></button>
                  )}
                </div>
              </div>
            ))}
            {f.type !== "yes_no" && (
              <div className="flex gap-3 pt-1">
                <button onClick={() => mutC((cs) => { cs.push({ id: uid("c"), label: `Choice ${cs.length + 1}` }); })} className="flex items-center gap-1 text-[14px] opacity-80 hover:opacity-100" style={{ color: t.answer }}>
                  <Plus size={14} /> Add choice
                </button>
                {(f.type === "multiple_choice") && !f.allowOther && (
                  <button onClick={() => editField(f.id, (x) => { x.allowOther = true; })} className="text-[14px] opacity-80 hover:opacity-100" style={{ color: t.answer }}>Add “Other”</button>
                )}
              </div>
            )}
            {f.allowOther && f.type === "multiple_choice" && (
              <div className="flex items-center gap-2 border px-2.5 py-2 opacity-70" style={{ ...answerStyle, borderRadius: radius }}>
                <span className="text-[17px]">Other</span>
                <button aria-label="Remove other" className="ml-auto" onClick={() => editField(f.id, (x) => { x.allowOther = false; })}><X size={14} /></button>
              </div>
            )}
          </div>
        );
      }
      case "rating":
        return <div className="flex gap-2 text-[38px]" style={{ color: t.answer }}>{Array.from({ length: f.steps ?? 5 }, (_, i) => <span key={i}>{f.shape === "heart" ? "♡" : f.shape === "thumb" ? "👍" : "☆"}</span>)}</div>;
      case "opinion_scale":
      case "nps": {
        const n = f.type === "nps" ? 11 : f.steps ?? 10;
        const start = f.type === "nps" ? 0 : f.startAtOne === false ? 0 : 1;
        return (
          <div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: n }, (_, i) => <span key={i} className="flex h-10 w-10 items-center justify-center border text-[16px]" style={{ ...answerStyle, borderRadius: 8, background: `${t.answer}14` }}>{i + start}</span>)}
            </div>
            <div className="mt-2 flex max-w-xl justify-between gap-3 text-[13px] opacity-80" style={{ color: t.answer }}>
              <input aria-label="Left label" value={f.leftLabel ?? ""} placeholder="Left label" onChange={(e) => editField(f.id, (x) => { x.leftLabel = e.target.value; })} className="w-1/3 bg-transparent outline-none placeholder:opacity-40" />
              <input aria-label="Right label" value={f.rightLabel ?? ""} placeholder="Right label" onChange={(e) => editField(f.id, (x) => { x.rightLabel = e.target.value; })} className="w-1/3 bg-transparent text-right outline-none placeholder:opacity-40" />
            </div>
          </div>
        );
      }
      case "contact_info":
        return (
          <div className="grid max-w-xl grid-cols-2 gap-4">
            {Object.entries(f.contactFields ?? {}).filter(([, on]) => on).map(([k]) => (
              <div key={k} className="border-b pb-1 text-[15px] opacity-70" style={answerStyle}>{({ firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone number", company: "Company" } as Record<string, string>)[k]}</div>
            ))}
          </div>
        );
      case "address":
        return (
          <div className="grid max-w-xl grid-cols-2 gap-4">
            {["Address", "Address line 2", "City", "State / Region", "Postcode / ZIP", "Country"].map((l, i) => (
              <div key={l} className={`border-b pb-1 text-[15px] opacity-70 ${i < 2 ? "col-span-2" : ""}`} style={answerStyle}>{l}</div>
            ))}
          </div>
        );
      case "video_audio":
        return <div className="inline-block border px-4 py-3 text-[16px]" style={{ ...answerStyle, borderRadius: 10 }}>{f.recordMode === "audio" ? "🎙️ Record audio" : f.recordMode === "video" ? "🎥 Record video" : "🎥 Record video or 🎙️ audio"} · up to {f.maxSeconds ?? 30}s</div>;
      case "scheduler":
        return <div className="inline-block border px-4 py-3 text-[16px]" style={{ ...answerStyle, borderRadius: 10 }}>📅 {f.scheduler?.provider === "calendly" ? "Calendly booking" : "Google Calendar slots"} · {f.scheduler?.durationMin} min</div>;
      case "signature":
        return <div className="flex h-28 max-w-md items-center justify-center border-2 border-dashed text-[15px] opacity-70" style={{ ...answerStyle, borderRadius: 12 }}>✍️ Sign here</div>;
      case "file_upload":
        return <div className="flex h-28 max-w-md items-center justify-center border-2 border-dashed text-[15px] opacity-70" style={{ ...answerStyle, borderRadius: 12 }}>⬆ Choose file (max {f.maxFileMb} MB)</div>;
      case "legal":
        return <div className="inline-flex items-center gap-3 border px-3 py-2 text-[17px]" style={{ ...answerStyle, borderRadius: radius }}>☐ I accept</div>;
      case "statement":
        return null;
      case "long_text":
        return <div className="max-w-xl border-b-2 pb-6 text-[22px] opacity-50" style={answerStyle}>{f.placeholder || "Type your answer here…"}</div>;
      default:
        return <div className="max-w-xl border-b-2 pb-2 text-[24px] opacity-50" style={answerStyle}>{f.placeholder || "Type your answer here…"}</div>;
    }
  };

  const body = (
    <div className={cn("w-full max-w-2xl", mobile ? "px-5 py-10" : "px-12 py-12")}>
      {sel.kind === "welcome" && (
        <>
          {form.welcome.media?.layout === "stack" && <MediaPreview m={form.welcome.media} mobile={mobile} />}
          <Auto label="Welcome title" value={form.welcome.title} onChange={(v) => update((f) => { f.welcome.title = v; })} className="text-[34px] font-bold leading-tight" style={{ color: t.question }} />
          <Auto label="Welcome description" placeholder="Add a description" value={form.welcome.description ?? ""} onChange={(v) => update((f) => { f.welcome.description = v; })} className="mt-2 text-[19px] opacity-80" style={{ color: t.question }} />
          <div className="mt-6 flex items-center gap-2">
            <input aria-label="Button text" value={form.welcome.buttonText} onChange={(e) => update((f) => { f.welcome.buttonText = e.target.value; })}
              className="w-40 px-4 py-2 text-[18px] font-medium outline-none" style={{ background: t.button, color: t.buttonText, borderRadius: RADIUS_PX[t.radius] }} />
          </div>
        </>
      )}

      {page && (
        <div className="space-y-10">
          {page.fields.map((f) => {
            const active = sel.kind === "field" && sel.id === f.id;
            return (
              <div key={f.id} onClick={() => setSel({ kind: "field", id: f.id })}
                className={cn("rounded-xl p-3 transition", page.fields.length > 1 && (active ? "ring-2 ring-white/60" : "ring-1 ring-white/10 hover:ring-white/30"))}>
                {f.media?.layout === "stack" && <MediaPreview m={f.media} mobile={mobile} />}
                <div className="flex items-start gap-2">
                  {form.settings.showNumbers && f.type !== "statement" && <span className="mt-2 text-[16px]" style={{ color: t.answer }}>{fieldNumber(form, f.id)}→</span>}
                  <div className="min-w-0 flex-1">
                    <Auto label="Question text" value={f.title} placeholder="Your question here" onChange={(v) => editField(f.id, (x) => { x.title = v; })}
                      className={cn("font-semibold leading-snug", mobile ? "text-[22px]" : "text-[26px]")} style={{ color: t.question }} />
                    {(f.description !== undefined || active) && (
                      <Auto label="Description" placeholder="Description (optional)" value={f.description ?? ""} onChange={(v) => editField(f.id, (x) => { x.description = v; })}
                        className="mt-1 text-[17px] opacity-70" style={{ color: t.question }} />
                    )}
                    <div className="mt-5">{renderInput(f)}</div>
                    {f.type === "statement" && <div className="mt-4">{okButton(f.buttonText || "Continue")}</div>}
                  </div>
                </div>
              </div>
            );
          })}
          {page.fields.some((f) => f.type !== "statement") && okButton("OK")}
          <div>
            <button onClick={() => onAddToPage(page.id)} className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-3 py-1.5 text-[14px] opacity-80 hover:opacity-100" style={{ color: t.question }}>
              <Plus size={14} /> Add content
            </button>
          </div>
        </div>
      )}

      {ending && (
        <>
          {ending.media?.layout === "stack" && <MediaPreview m={ending.media} mobile={mobile} />}
          {ending.kind === "redirect" ? (
            <div style={{ color: t.question }}>
              <p className="text-[13px] uppercase tracking-wide opacity-60">Redirect to URL</p>
              <input aria-label="Redirect URL" value={ending.redirectUrl ?? ""} placeholder="https://yourwebsite.com/thank-you"
                onChange={(e) => update((f) => { const x = f.endings.find((y) => y.id === ending.id)!; x.redirectUrl = e.target.value; })}
                className="mt-2 w-full border-b-2 bg-transparent py-2 text-[24px] outline-none placeholder:opacity-40" style={{ borderColor: t.answer, color: t.answer }} />
              <p className="mt-3 text-[14px] opacity-70">Respondents are sent here right after they submit.</p>
              <Auto label="Message shown while redirecting" value={ending.title} onChange={(v) => update((f) => { f.endings.find((y) => y.id === ending.id)!.title = v; })} className="mt-4 text-[20px] font-semibold" style={{ color: t.question }} />
            </div>
          ) : (
            <>
              <Auto label="Ending title" value={ending.title} onChange={(v) => update((f) => { f.endings.find((y) => y.id === ending.id)!.title = v; })} className="text-[34px] font-bold leading-tight" style={{ color: t.question }} />
              <Auto label="Ending description" placeholder="Add a description" value={ending.description ?? ""} onChange={(v) => update((f) => { f.endings.find((y) => y.id === ending.id)!.description = v; })} className="mt-2 text-[19px] opacity-80" style={{ color: t.question }} />
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <input aria-label="Ending button text" placeholder="Button text (optional)" value={ending.buttonText ?? ""} onChange={(e) => update((f) => { f.endings.find((y) => y.id === ending.id)!.buttonText = e.target.value; })}
                  className="w-48 px-4 py-2 text-[17px] outline-none placeholder:opacity-60" style={{ background: t.button, color: t.buttonText, borderRadius: RADIUS_PX[t.radius] }} />
                <input aria-label="Ending button link" placeholder="Button link https://…" value={ending.buttonLink ?? ""} onChange={(e) => update((f) => { f.endings.find((y) => y.id === ending.id)!.buttonLink = e.target.value; })}
                  className="w-56 border-b bg-transparent px-1 py-2 text-[15px] outline-none placeholder:opacity-50" style={{ color: t.question, borderColor: `${t.question}55` }} />
              </div>
              {form.scoring && <p className="mt-4 text-[13px] opacity-60" style={{ color: t.question }}>Tip: use {"{{var:score}}"} to show the respondent&apos;s score.</p>}
            </>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-[#ece8f0]">
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4 md:p-8">
        <div
          className={cn("relative flex overflow-hidden shadow-xl transition-all", mobile ? "h-[min(720px,100%)] w-[375px] rounded-[28px] border-[8px] border-ink/80" : "h-full w-full max-w-[1100px] rounded-xl")}
          style={{ backgroundColor: t.background, fontFamily: t.font, backgroundImage: (media?.layout === "wallpaper" ? media.src : t.bgImage) ? `url("${media?.layout === "wallpaper" ? media.src : t.bgImage}")` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}
        >
          {t.logo && <img src={t.logo} alt="Logo" className={cn("absolute top-4 z-10 max-h-9 max-w-[140px] object-contain", t.logoAlign === "left" ? "left-5" : t.logoAlign === "right" ? "right-5" : "left-1/2 -translate-x-1/2")} />}
          <div className={cn("flex min-w-0 flex-1 items-center overflow-y-auto", side === "split-left" && "order-2")}>{body}</div>
          {side && media && <div className="w-1/2 shrink-0"><MediaPreview m={media} mobile={false} /></div>}
        </div>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, ChevronDown, ChevronUp, Globe } from "lucide-react";
import type { AnswerValue, Ending, Field, Form, Media, Page } from "@/lib/types";
import { RADIUS_PX } from "@/lib/themes";
import { responseId } from "@/lib/id";
import { publicApi, type ResponsePayload } from "@/lib/publicApi";
import { allFields, fieldNumber, initialVars, isAnswered, pipe, resolveNext, type Ctx } from "@/lib/logic";
import { FieldInput } from "./Inputs";

export interface RunnerProps {
  form: Form;
  mode: "live" | "preview";
  /** force the narrow/mobile layout (used by the builder's mobile preview and embeds) */
  compact?: boolean;
  hidden?: Record<string, string>;
  embed?: boolean;
}

type Stage = { kind: "welcome" } | { kind: "page"; id: string } | { kind: "ending"; id: string };

function validate(field: Field, v: AnswerValue): string | undefined {
  if (field.type === "statement") return;
  // every question has to be answered before moving on
  if (!isAnswered(v)) return "Please fill this in";
  const s = String(v);
  if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "Hmm… that email doesn't look right";
  if (field.type === "website" && !/^https?:\/\/[^\s.]+\.[^\s]+$/.test(s)) return "Please enter a valid URL, e.g. https://example.com";
  if (field.type === "phone" && s.replace(/\D/g, "").length < 6) return "Please enter a valid phone number";
  if (field.type === "number") {
    if (field.min !== undefined && Number(v) < field.min) return `Must be at least ${field.min}`;
    if (field.max !== undefined && Number(v) > field.max) return `Must be at most ${field.max}`;
  }
  if (field.type === "address") {
    const o = v as Record<string, string>;
    if (!(o.line1 && o.city && o.zip && o.country)) return "Please complete the street, city, postcode and country";
  }
  if (field.type === "contact_info") {
    const o = v as Record<string, string>;
    const act = Object.entries(field.contactFields ?? {}).filter(([, on]) => on).map(([k]) => k);
    if (act.some((k) => !o[k])) return "Please complete all contact fields";
    if (o.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email)) return "Hmm… that email doesn't look right";
  }
  return undefined;
}

export function FormRunner({ form, mode, compact, hidden: hiddenProp, embed }: RunnerProps) {
  const theme = form.theme;
  const live = mode === "live";

  const hidden = useMemo(() => {
    const h: Record<string, string> = { ...(hiddenProp ?? {}) };
    return h;
  }, [hiddenProp]);

  const [lang, setLang] = useState("en");
  const [stage, setStage] = useState<Stage>(() =>
    form.welcome.enabled ? { kind: "welcome" } : { kind: "page", id: form.pages[0]?.id ?? "" },
  );
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [vars, setVars] = useState<Record<string, number | string>>(() => initialVars(form));
  const [history, setHistory] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dir, setDir] = useState(1);
  const respRef = useRef<string | undefined>(undefined);
  const [now] = useState(() => Date.now());
  const reached = useRef<string[]>([]);
  const startedAt = useRef(0);
  const submitting = useRef(false);
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState("");
  const slug = form.share.slug;

  const tr = useCallback(
    (key: string, fallback: string) => (lang === "en" ? fallback : form.settings.translations[lang]?.[key] || fallback),
    [lang, form.settings.translations],
  );

  const ctx: Ctx = { answers, vars, hidden };
  const page: Page | undefined = stage.kind === "page" ? form.pages.find((p) => p.id === stage.id) : undefined;
  const ending: Ending | undefined = stage.kind === "ending" ? form.endings.find((e) => e.id === stage.id) : undefined;
  const mobile = !!compact;

  /** progress is saved as the respondent goes; a hiccup here must never interrupt them */
  const sendProgress = (payload: Partial<ResponsePayload>) => {
    if (!respRef.current) return;
    publicApi.saveResponse(slug, respRef.current, {
      answers: {}, reached: reached.current, vars: {}, hidden, lang, startedAt: startedAt.current,
      device: typeof window !== "undefined" && window.innerWidth < 640 ? "mobile" : "desktop",
      ...payload,
    }).catch(() => {});
  };

  const begin = () => {
    startedAt.current = Date.now();
    if (live) {
      respRef.current = responseId();
      sendProgress({ vars: initialVars(form) });
    }
  };

  // the first page (no welcome) starts the response on mount
  useEffect(() => {
    if (live && stage.kind === "page" && !respRef.current) {
      begin();
      reached.current = [stage.id];
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startFromWelcome = () => {
    if (!respRef.current) begin();
    const first = form.pages[0];
    if (!first) return;
    reached.current = [first.id];
    setDir(1);
    setStage({ kind: "page", id: first.id });
  };

  const submitPage = async () => {
    if (!page || submitting.current) return;
    const errs: Record<string, string> = {};
    for (const f of page.fields) {
      const e = validate(f, answers[f.id]);
      if (e) errs[f.id] = e;
    }
    setErrors(errs);
    setFormError("");
    if (Object.keys(errs).length) return;

    const { next, vars: nv } = resolveNext(form, page.id, ctx);
    if (next.kind === "page") {
      reached.current = [...new Set([...reached.current, next.id])];
      sendProgress({ answers, vars: nv });
      setVars(nv);
      setDir(1);
      setHistory((h) => [...h, page.id]);
      setStage(next);
      return;
    }

    const end = form.endings.find((e) => e.id === next.id) ?? form.endings[0];
    if (respRef.current) {
      // the final submit is validated by the server: only show the ending once it is accepted
      submitting.current = true;
      setSending(true);
      try {
        await publicApi.saveResponse(slug, respRef.current, {
          answers, reached: reached.current, vars: nv, hidden, lang, startedAt: startedAt.current,
          device: window.innerWidth < 640 ? "mobile" : "desktop", completed: true, endingId: end?.id,
        });
      } catch (e) {
        submitting.current = false;
        setSending(false);
        setFormError(e instanceof Error ? e.message : "Couldn't submit your answers. Please try again.");
        return;
      }
      setSending(false);
    }
    setVars(nv);
    setDir(1);
    setHistory((h) => [...h, page.id]);
    if (end) {
      setStage({ kind: "ending", id: end.id });
      if (end.kind === "redirect" && end.redirectUrl && live) {
        setTimeout(() => {
          try { (window.top ?? window).location.href = end.redirectUrl!; } catch { window.location.href = end.redirectUrl!; }
        }, 1200);
      }
    }
  };

  // single-choice questions auto-advance from a timer: always call the latest submit
  const submitRef = useRef(submitPage);
  useEffect(() => {
    submitRef.current = submitPage;
  });

  const goBack = () => {
    if (!history.length) {
      if (form.welcome.enabled) { setDir(-1); setStage({ kind: "welcome" }); }
      return;
    }
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setDir(-1);
    setStage({ kind: "page", id: prev });
  };

  // Enter to continue
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      // ↑ / ↓ move between questions, unless the key belongs to the field (multi-line text, select, number or range stepper)
      const ownsArrows = t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable ||
        (t.tagName === "INPUT" && ["number", "range", "date", "radio"].includes((t as HTMLInputElement).type));
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && stage.kind === "page" && !ownsArrows) {
        e.preventDefault();
        if (e.key === "ArrowDown") void submitPage(); else goBack();
        return;
      }
      if (e.key !== "Enter" || e.metaKey) return;
      if (t.tagName === "TEXTAREA" && e.shiftKey) return;
      if (t.tagName === "BUTTON" && !t.dataset.ok) return;
      if (stage.kind === "welcome") { e.preventDefault(); startFromWelcome(); }
      else if (stage.kind === "page") { e.preventDefault(); void submitPage(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  // closed / unpublished
  const closed = form.settings.closeDate && new Date(form.settings.closeDate).getTime() < now;
  const total = form.pages.length;
  const doneCount = stage.kind === "ending" ? total : stage.kind === "page" ? form.pages.findIndex((p) => p.id === stage.id) : 0;

  const btnStyle: React.CSSProperties = {
    background: theme.button, color: theme.buttonText, borderRadius: RADIUS_PX[theme.radius],
  };

  const media: Media | undefined =
    stage.kind === "welcome" ? form.welcome.media
    : page && page.fields.length === 1 ? page.fields[0].media
    : ending?.media;
  const splitSide = media && !mobile && (media.layout === "split-left" || media.layout === "split-right") ? media.layout : undefined;
  const wallpaper = media?.layout === "wallpaper";
  const bg = wallpaper && media ? media.src : theme.bgImage;

  const brand = !form.settings.removeBranding;

  if (closed && live)
    return <Shell theme={theme}><Center theme={theme} title="Form closed" body={form.settings.closedMessage} /></Shell>;
  if (live && form.status !== "published")
    return <Shell theme={theme}><Center theme={theme} title="This form isn't published" body="Publish it from the builder to start collecting responses." /></Shell>;

  const motionProps = {
    initial: { opacity: 0, y: dir * 36 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: dir * -36 },
    transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
  };

  const content = (
    <AnimatePresence mode="wait" initial={false}>
      {stage.kind === "welcome" && (
        <motion.div key="welcome" {...motionProps} className="w-full max-w-2xl">
          {form.welcome.media && form.welcome.media.layout === "stack" && <MediaView m={form.welcome.media} className="mb-6 max-h-56" />}
          <h1 className={`font-bold leading-tight ${mobile ? "text-[28px]" : "text-[40px]"}`} style={{ color: theme.question }}>
            {pipe(tr("welcome.title", form.welcome.title), form, ctx)}
          </h1>
          {form.welcome.description && (
            <p className="mt-3 text-[20px] opacity-80" style={{ color: theme.question }}>
              {pipe(tr("welcome.description", form.welcome.description), form, ctx)}
            </p>
          )}
          <div className="mt-8 flex items-center gap-4">
            <button data-ok onClick={startFromWelcome} className="px-6 py-3 text-[20px] font-medium transition hover:opacity-90" style={btnStyle}>
              {tr("welcome.button", form.welcome.buttonText || "Start")}
            </button>
            <span className="hidden text-[14px] opacity-60 md:inline" style={{ color: theme.question }}>press <b>Enter ↵</b></span>
          </div>
        </motion.div>
      )}

      {page && (
        <motion.div
          key={page.id}
          {...motionProps}
          className="w-full max-w-2xl space-y-12"
          onClick={(e) => {
            // after a mouse selection, release focus so Enter continues to the next question
            const btn = (e.target as HTMLElement).closest("button");
            if (btn && !btn.dataset.ok && e.detail > 0) btn.blur();
          }}
        >
          {page.fields.map((f, idx) => {
            const n = fieldNumber(form, f.id);
            return (
              <div key={f.id}>
                {f.media && f.media.layout === "stack" && <MediaView m={f.media} className="mb-5 max-h-52" />}
                <div className="flex items-start gap-2">
                  {form.settings.showNumbers && f.type !== "statement" && (
                    <span className="mt-2 flex shrink-0 items-center gap-0.5 text-[18px]" style={{ color: theme.answer }}>
                      {n}<ArrowRight size={16} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h2 className={`font-semibold leading-snug ${mobile ? "text-[22px]" : "text-[28px]"}`} style={{ color: theme.question }}>
                      {pipe(tr(`${f.id}.title`, f.title), form, ctx)}
                      {f.type !== "statement" && <span className="ml-1" style={{ color: theme.answer }}>*</span>}
                    </h2>
                    {f.description && (
                      <p className="mt-2 text-[18px] opacity-70" style={{ color: theme.question }}>
                        {pipe(tr(`${f.id}.description`, f.description), form, ctx)}
                      </p>
                    )}
                    {f.type !== "statement" && (
                      <div className="mt-6">
                        <FieldInput
                          field={f}
                          value={answers[f.id]}
                          onChange={(v) => { setAnswers((a) => ({ ...a, [f.id]: v })); setErrors((e) => ({ ...e, [f.id]: "" })); }}
                          onSubmit={() => void submitRef.current()}
                          theme={theme}
                          autoFocus={idx === 0}
                          tr={tr}
                          error={errors[f.id]}
                        />
                      </div>
                    )}
                    {errors[f.id] && (
                      <p role="alert" className="mt-3 inline-block rounded bg-red-500/90 px-3 py-1 text-[14px] text-white">{errors[f.id]}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          <div className="flex items-center gap-4">
            <button data-ok onClick={() => void submitPage()} disabled={sending} className="inline-flex items-center gap-2 px-5 py-2.5 text-[20px] font-medium transition hover:opacity-90 disabled:opacity-60" style={btnStyle}>
              {sending ? "Submitting…" : page.fields.length === 1 && page.fields[0].type === "statement" ? page.fields[0].buttonText || "Continue" : tr("ok", "OK")}
              <Check size={20} />
            </button>
            <span className="hidden text-[14px] opacity-60 md:inline" style={{ color: theme.question }}>press <b>Enter ↵</b></span>
          </div>
          {formError && <p role="alert" className="inline-block rounded bg-red-500/90 px-3 py-1 text-[14px] text-white">{formError}</p>}
        </motion.div>
      )}

      {ending && (
        <motion.div key={ending.id} {...motionProps} className="w-full max-w-2xl">
          {ending.media && ending.media.layout === "stack" && <MediaView m={ending.media} className="mb-6 max-h-56" />}
          <h1 className={`font-bold leading-tight ${mobile ? "text-[28px]" : "text-[40px]"}`} style={{ color: theme.question }}>
            {pipe(tr(`ending.${ending.id}.title`, ending.title), form, ctx)}
          </h1>
          {ending.description && (
            <p className="mt-3 text-[20px] opacity-80" style={{ color: theme.question }}>
              {pipe(tr(`ending.${ending.id}.description`, ending.description), form, ctx)}
            </p>
          )}
          {ending.kind === "redirect" && ending.redirectUrl && (
            <p className="mt-4 text-[16px] opacity-70" style={{ color: theme.question }}>
              {live ? "Redirecting you…" : `Preview: respondents would be redirected to ${ending.redirectUrl}`}
            </p>
          )}
          {ending.kind === "ending" && ending.buttonText && (
            <a href={ending.buttonLink || "#"} target={ending.buttonLink ? "_blank" : undefined} rel="noreferrer"
              className="mt-8 inline-block px-6 py-3 text-[20px] font-medium" style={btnStyle}>
              {ending.buttonText}
            </a>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div
      className="relative flex h-full min-h-[480px] w-full flex-col overflow-hidden"
      style={{
        backgroundColor: theme.background,
        fontFamily: theme.font,
        backgroundImage: bg ? `url("${bg}")` : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {form.settings.showProgress && stage.kind !== "welcome" && (
        <div className="absolute left-0 top-0 z-20 h-1.5 w-full bg-black/15">
          <div className="h-full transition-all duration-500" style={{ width: `${(doneCount / Math.max(1, total)) * 100}%`, background: theme.answer }} />
        </div>
      )}

      {theme.logo && (
        <div className={`absolute top-4 z-10 px-6 ${theme.logoAlign === "center" ? "left-0 right-0 text-center" : theme.logoAlign === "right" ? "right-0" : "left-0"}`}>
          <img src={theme.logo} alt="Logo" className="inline-block max-h-10 max-w-[160px] object-contain" />
        </div>
      )}

      {embed ? null : null}

      <div className={`relative z-10 flex min-h-0 flex-1 ${splitSide === "split-left" ? "flex-row-reverse" : "flex-row"}`}>
        <div className={`flex min-h-0 flex-1 items-center overflow-y-auto ${mobile ? "px-6 py-16" : "px-10 py-16 md:px-20"} ${!mobile && stage.kind !== "welcome" && media?.layout === "float-left" ? "md:pl-[30%]" : ""} ${!mobile && stage.kind !== "welcome" && media?.layout === "float-right" ? "md:pr-[30%]" : ""}`}>
          {content}
        </div>
        {splitSide && media && (
          <div className="hidden w-1/2 md:block">
            <MediaView m={media} />
          </div>
        )}
      </div>

      {/* floating media layouts */}
      {media && !mobile && (media.layout === "float-left" || media.layout === "float-right") && stage.kind !== "welcome" && (
        <div className={`pointer-events-none absolute top-1/2 hidden w-1/4 -translate-y-1/2 md:block ${media.layout === "float-left" ? "left-6" : "right-6"}`}>
          <MediaView m={media} className="rounded-xl shadow-xl" />
        </div>
      )}

      {/* footer */}
      <div className="relative z-20 flex items-center justify-between px-5 pb-4 text-[13px]" style={{ color: theme.question }}>
        <div className="flex items-center gap-3">
          {form.settings.languages.length > 0 && (
            <label className="flex items-center gap-1.5 rounded-md bg-black/20 px-2 py-1">
              <Globe size={14} />
              <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)} className="bg-transparent text-[13px] outline-none">
                <option value="en" style={{ color: "#222" }}>English</option>
                {form.settings.languages.map((l) => <option key={l.code} value={l.code} style={{ color: "#222" }}>{l.name}</option>)}
              </select>
            </label>
          )}
          {stage.kind === "page" && form.settings.showProgress && (
            <span className="opacity-70">{doneCount} of {total} answered</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {stage.kind === "page" && (
            <div className="flex overflow-hidden rounded-md" style={{ background: theme.button, color: theme.buttonText }}>
              <button aria-label="Previous question" onClick={goBack} className="p-1.5 hover:opacity-80"><ChevronUp size={18} /></button>
              <button aria-label="Next question" onClick={() => void submitPage()} className="p-1.5 hover:opacity-80"><ChevronDown size={18} /></button>
            </div>
          )}
          {brand && (
            <span className="rounded-md bg-white px-2 py-1 text-[12px] font-medium text-ink shadow-sm">Powered by <b>Askly</b></span>
          )}
        </div>
      </div>
    </div>
  );
}

function MediaView({ m, className = "" }: { m: Media; className?: string }) {
  return m.kind === "video" ? (
    /youtube|youtu\.be|vimeo/.test(m.src)
      ? <iframe src={toEmbed(m.src)} className={`aspect-video w-full rounded-lg ${className}`} allowFullScreen title="Video" />
      : <video src={m.src} controls className={`w-full rounded-lg ${className}`} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={m.src} alt="" className={`h-full w-full object-cover ${className}`} />
  );
}

function toEmbed(u: string) {
  const yt = u.match(/(?:youtu\.be\/|v=)([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = u.match(/vimeo\.com\/(\d+)/);
  return vm ? `https://player.vimeo.com/video/${vm[1]}` : u;
}

function Shell({ theme, children }: { theme: Form["theme"]; children: React.ReactNode }) {
  return <div className="flex h-full min-h-[480px] w-full items-center justify-center" style={{ background: theme.background, fontFamily: theme.font }}>{children}</div>;
}
function Center({ theme, title, body }: { theme: Form["theme"]; title: string; body: string }) {
  return (
    <div className="max-w-lg px-6 text-center">
      <h1 className="text-[32px] font-bold" style={{ color: theme.question }}>{title}</h1>
      <p className="mt-3 text-[18px] opacity-80" style={{ color: theme.question }}>{body}</p>
    </div>
  );
}

export { allFields };

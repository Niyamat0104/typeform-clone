"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Heart, Mic, Square, Star, ThumbsUp, Upload, Video as VideoIcon } from "lucide-react";
import type { AnswerValue, Field, Theme } from "@/lib/types";
import { fileToDataUrl } from "@/components/ui/ui";

interface Props {
  field: Field;
  value: AnswerValue;
  onChange: (v: AnswerValue) => void;
  onSubmit: () => void;
  theme: Theme;
  autoFocus?: boolean;
  tr: (key: string, fallback: string) => string;
  error?: string;
}

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function shuffleStable<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) | 0;
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function FieldInput(p: Props) {
  const { field: f } = p;
  switch (f.type) {
    case "short_text":
    case "email":
    case "phone":
    case "website":
    case "number":
    case "date":
      return <LineInput {...p} />;
    case "long_text":
      return <LongInput {...p} />;
    case "multiple_choice":
    case "picture_choice":
    case "yes_no":
      return <ChoiceInput {...p} />;
    case "dropdown":
      return <DropdownInput {...p} />;
    case "ranking":
      return <RankingInput {...p} />;
    case "legal":
      return <LegalInput {...p} />;
    case "rating":
      return <RatingInput {...p} />;
    case "opinion_scale":
    case "nps":
      return <ScaleInput {...p} />;
    case "contact_info":
      return <ContactInput {...p} />;
    case "address":
      return <AddressInput {...p} />;
    case "file_upload":
      return <FileInput {...p} />;
    case "scheduler":
      return <SchedulerInput {...p} />;
    case "signature":
      return <SignatureInput {...p} />;
    case "video_audio":
      return <RecordInput {...p} />;
    default:
      return null;
  }
}

function LineInput({ field, value, onChange, theme, autoFocus, tr }: Props) {
  const typeMap: Record<string, string> = { email: "email", phone: "tel", website: "url", number: "number", date: "date", short_text: "text" };
  const ph: Record<string, string> = {
    email: "name@example.com", phone: "+1 555 000 0000", website: "https://", number: "Type a number…", short_text: "Type your answer here…", date: "",
  };
  return (
    <input
      autoFocus={autoFocus}
      type={typeMap[field.type]}
      value={value === undefined ? "" : String(value)}
      min={field.min}
      max={field.max}
      maxLength={field.maxLength}
      placeholder={tr(`${field.id}.placeholder`, field.placeholder ?? ph[field.type])}
      onChange={(e) => onChange(field.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)}
      className="w-full border-0 border-b-2 bg-transparent py-2 text-[26px] outline-none placeholder:opacity-40 md:text-[30px]"
      style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
      aria-label={field.title}
    />
  );
}

function LongInput({ field, value, onChange, theme, autoFocus, tr }: Props) {
  return (
    <div>
      <textarea
        autoFocus={autoFocus}
        rows={3}
        value={String(value ?? "")}
        maxLength={field.maxLength}
        placeholder={tr(`${field.id}.placeholder`, field.placeholder ?? "Type your answer here…")}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none border-0 border-b-2 bg-transparent py-2 text-[24px] outline-none placeholder:opacity-40"
        style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
        aria-label={field.title}
      />
      <p className="mt-2 text-[13px] opacity-60">
        Shift ⇧ + Enter ↵ to make a line break
      </p>
    </div>
  );
}

function ChoiceInput({ field, value, onChange, theme, autoFocus, tr, onSubmit }: Props) {
  const multiple = !!field.multiple && field.type !== "yes_no";
  const choices = useMemo(() => (field.randomize ? shuffleStable(field.choices ?? [], field.id) : field.choices ?? []), [field.choices, field.randomize, field.id]);
  const picked: string[] = Array.isArray(value) ? value : value ? [String(value)] : [];
  const [other, setOther] = useState("");
  const wrap = useRef<HTMLDivElement>(null);

  const toggle = (id: string) => {
    if (multiple) onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    else {
      onChange(id);
      if (field.type !== "picture_choice") setTimeout(onSubmit, 350);
    }
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const i = letters.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0 && choices[i] && !e.metaKey && !e.ctrlKey) toggle(choices[i].id);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const pic = field.type === "picture_choice";
  const radius = theme.radius === "full" ? "12px" : theme.radius === "none" ? "0" : theme.radius === "sm" ? "4px" : "8px";
  return (
    <div ref={wrap} className={pic ? "grid grid-cols-2 gap-3 md:grid-cols-3" : "flex max-w-md flex-col gap-2"}>
      {choices.map((c, i) => {
        const on = picked.includes(c.id);
        return (
          <button
            key={c.id}
            autoFocus={autoFocus && i === 0}
            type="button"
            onClick={() => toggle(c.id)}
            className={`group relative flex items-center gap-3 border text-left transition ${pic ? "flex-col overflow-hidden p-0" : "px-3 py-2.5"}`}
            style={{
              borderColor: theme.answer,
              background: on ? `${theme.answer}40` : `${theme.answer}14`,
              color: theme.answer,
              borderRadius: radius,
              borderWidth: on ? 2 : 1,
            }}
          >
            {pic && (
              <div className="aspect-[4/3] w-full bg-black/10">
                {c.image ? <img src={c.image} alt={c.label} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs opacity-60">No image</div>}
              </div>
            )}
            <span className={`flex w-full items-center gap-3 ${pic ? "px-3 pb-3" : ""}`}>
              <span
                className="flex h-6 min-w-6 items-center justify-center border text-[12px] font-semibold"
                style={{ borderColor: theme.answer, borderRadius: "4px", background: on ? theme.answer : "transparent", color: on ? theme.background : theme.answer }}
              >
                {on ? <Check size={14} strokeWidth={3} /> : letters[i]}
              </span>
              <span className="flex-1 text-[18px]">{tr(`${field.id}.choice.${c.id}`, c.label)}</span>
            </span>
          </button>
        );
      })}
      {field.allowOther && !pic && (
        <div className="flex items-center gap-3 border px-3 py-2.5" style={{ borderColor: theme.answer, color: theme.answer, borderRadius: radius, background: `${theme.answer}14` }}>
          <span className="flex h-6 min-w-6 items-center justify-center rounded border text-[12px] font-semibold" style={{ borderColor: theme.answer }}>
            {letters[choices.length]}
          </span>
          <input
            value={other}
            placeholder="Other"
            onChange={(e) => {
              setOther(e.target.value);
              const rest = picked.filter((x) => !x.startsWith("other:"));
              const val = e.target.value ? [...(multiple ? rest : []), `other:${e.target.value}`] : rest;
              onChange(multiple ? val : val[0]);
            }}
            className="w-full bg-transparent text-[18px] outline-none placeholder:opacity-60"
          />
        </div>
      )}
    </div>
  );
}

function DropdownInput({ field, value, onChange, theme, tr }: Props) {
  return (
    <select
      value={String(value ?? "")}
      onChange={(e) => onChange(e.target.value)}
      className="w-full max-w-md border-0 border-b-2 bg-transparent py-2 text-[24px] outline-none"
      style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
      aria-label={field.title}
    >
      <option value="" style={{ color: "#333" }}>Type or select an option</option>
      {(field.choices ?? []).map((c) => (
        <option key={c.id} value={c.id} style={{ color: "#333" }}>{tr(`${field.id}.choice.${c.id}`, c.label)}</option>
      ))}
    </select>
  );
}

function RankingInput({ field, value, onChange, theme }: Props) {
  const ids = (field.choices ?? []).map((c) => c.id);
  const order: string[] = Array.isArray(value) && value.length === ids.length ? value : ids;
  const move = (i: number, d: number) => {
    const o = [...order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    onChange(o);
  };
  useEffect(() => {
    if (!Array.isArray(value)) onChange(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex max-w-md flex-col gap-2">
      {order.map((id, i) => (
        <div key={id} className="flex items-center gap-3 border px-3 py-2.5" style={{ borderColor: theme.answer, color: theme.answer, background: `${theme.answer}14`, borderRadius: 8 }}>
          <span className="flex h-6 w-6 items-center justify-center rounded text-[12px] font-semibold" style={{ background: theme.answer, color: theme.background }}>{i + 1}</span>
          <span className="flex-1 text-[18px]">{field.choices?.find((c) => c.id === id)?.label}</span>
          <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="px-1 opacity-70 hover:opacity-100">↑</button>
          <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="px-1 opacity-70 hover:opacity-100">↓</button>
        </div>
      ))}
    </div>
  );
}

function LegalInput({ field, value, onChange, theme }: Props) {
  const on = !!value;
  return (
    <button
      type="button"
      onClick={() => onChange(on ? undefined : true)}
      className="flex max-w-md items-center gap-3 border px-3 py-2.5 text-left"
      style={{ borderColor: theme.answer, color: theme.answer, background: on ? `${theme.answer}40` : `${theme.answer}14`, borderRadius: 8 }}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded border" style={{ borderColor: theme.answer, background: on ? theme.answer : "transparent", color: theme.background }}>
        {on && <Check size={14} strokeWidth={3} />}
      </span>
      <span className="text-[18px]">I accept</span>
    </button>
  );
}

function RatingInput({ field, value, onChange, theme }: Props) {
  const n = field.steps ?? 5;
  const v = Number(value ?? 0);
  const [hover, setHover] = useState(0);
  const Icon = field.shape === "heart" ? Heart : field.shape === "thumb" ? ThumbsUp : Star;
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.title}>
      {Array.from({ length: n }, (_, i) => i + 1).map((i) => {
        const on = i <= (hover || v);
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={v === i}
            aria-label={`${i} of ${n}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(i)}
            className="transition hover:scale-110"
            style={{ color: theme.answer }}
          >
            <Icon size={44} strokeWidth={1.5} fill={on ? theme.answer : "none"} />
          </button>
        );
      })}
    </div>
  );
}

function ScaleInput({ field, value, onChange, theme }: Props) {
  const nps = field.type === "nps";
  const steps = nps ? 11 : field.steps ?? 10;
  const start = nps ? 0 : field.startAtOne === false ? 0 : 1;
  const nums = Array.from({ length: steps }, (_, i) => i + (nps ? 0 : start));
  const list = nps ? nums : Array.from({ length: steps }, (_, i) => i + start);
  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap gap-2">
        {list.map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className="flex h-12 w-12 items-center justify-center border text-[18px] font-medium transition hover:scale-105"
              style={{ borderColor: theme.answer, color: on ? theme.background : theme.answer, background: on ? theme.answer : `${theme.answer}14`, borderRadius: 8 }}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[14px] opacity-75" style={{ color: theme.answer }}>
        <span>{field.leftLabel}</span>
        <span>{field.centerLabel}</span>
        <span>{field.rightLabel}</span>
      </div>
    </div>
  );
}

function ContactInput({ field, value, onChange, theme }: Props) {
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const labels: Record<string, string> = { firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone number", company: "Company" };
  const active = Object.entries(field.contactFields ?? {}).filter(([, on]) => on);
  return (
    <div className="grid max-w-2xl gap-5 md:grid-cols-2">
      {active.map(([k]) => (
        <label key={k} className="block">
          <span className="text-[14px] opacity-70" style={{ color: theme.answer }}>{labels[k]}</span>
          <input
            type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
            value={v[k] ?? ""}
            onChange={(e) => onChange({ ...v, [k]: e.target.value })}
            className="mt-1 w-full border-0 border-b-2 bg-transparent py-1.5 text-[22px] outline-none"
            style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
          />
        </label>
      ))}
    </div>
  );
}

function AddressInput({ value, onChange, theme }: Props) {
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const rows: [string, string, string][] = [
    ["line1", "Address", "md:col-span-2"], ["line2", "Address line 2 (optional)", "md:col-span-2"],
    ["city", "City", ""], ["state", "State / Region", ""], ["zip", "Postcode / ZIP", ""], ["country", "Country", ""],
  ];
  return (
    <div className="grid max-w-2xl gap-5 md:grid-cols-2">
      {rows.map(([k, label, span]) => (
        <label key={k} className={`block ${span}`}>
          <span className="text-[14px] opacity-70" style={{ color: theme.answer }}>{label}</span>
          <input
            value={v[k] ?? ""}
            maxLength={120}
            autoComplete={({ line1: "address-line1", line2: "address-line2", city: "address-level2", state: "address-level1", zip: "postal-code", country: "country-name" } as Record<string, string>)[k]}
            onChange={(e) => onChange({ ...v, [k]: e.target.value })}
            className="mt-1 w-full border-0 border-b-2 bg-transparent py-1.5 text-[22px] outline-none"
            style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
          />
        </label>
      ))}
    </div>
  );
}

function FileInput({ field, value, onChange, theme }: Props) {
  const [err, setErr] = useState("");
  const v = value as { name: string; size: number } | undefined;
  return (
    <div>
      <label
        className="flex max-w-md cursor-pointer flex-col items-center gap-2 border-2 border-dashed px-6 py-10 text-center"
        style={{ borderColor: `${theme.answer}88`, color: theme.answer, borderRadius: 12 }}
      >
        <Upload size={28} />
        <span className="text-[18px]">{v ? v.name : "Choose file"}</span>
        <span className="text-[13px] opacity-70">{v ? `${(v.size / 1024).toFixed(0)} KB` : `Up to ${field.maxFileMb ?? 5} MB`}</span>
        <input
          type="file"
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > (field.maxFileMb ?? 5) * 1024 * 1024) return setErr(`File must be under ${field.maxFileMb ?? 5} MB`);
            setErr("");
            void fileToDataUrl; // only metadata is kept; contents stay on the device
            onChange({ name: file.name, size: file.size });
          }}
        />
      </label>
      {err && <p className="mt-2 text-sm text-red-400">{err}</p>}
    </div>
  );
}

function SchedulerInput({ field, value, onChange, theme }: Props) {
  const s = field.scheduler;
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const days = useMemo(() => {
    const out: string[] = [];
    const d = new Date();
    while (out.length < 6) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() % 6) out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }, []);
  const times = ["09:00", "10:30", "13:00", "14:30", "16:00"];
  if (s?.provider === "calendly" && s.url) {
    return (
      <div className="max-w-md" style={{ color: theme.answer }}>
        <a href={s.url} target="_blank" rel="noreferrer" className="inline-block rounded-lg border px-4 py-3 text-[18px] underline" style={{ borderColor: theme.answer }}>
          Open Calendly to book a time ↗
        </a>
        <label className="mt-4 flex items-center gap-2 text-[16px]">
          <input type="checkbox" checked={v.booked === "yes"} onChange={(e) => onChange(e.target.checked ? { booked: "yes" } : undefined)} />
          I&apos;ve booked my slot
        </label>
      </div>
    );
  }
  return (
    <div className="max-w-xl" style={{ color: theme.answer }}>
      <p className="mb-2 text-[13px] opacity-70">{s?.durationMin ?? 30}-minute meeting · times shown in your timezone</p>
      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <button key={d} type="button" onClick={() => onChange({ ...v, date: d })} className="border px-3 py-2 text-[15px]"
            style={{ borderColor: theme.answer, borderRadius: 8, background: v.date === d ? theme.answer : "transparent", color: v.date === d ? theme.background : theme.answer }}>
            {new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
          </button>
        ))}
      </div>
      {v.date && (
        <div className="mt-4 flex flex-wrap gap-2">
          {times.map((t) => (
            <button key={t} type="button" onClick={() => onChange({ ...v, time: t })} className="border px-3 py-2 text-[15px]"
              style={{ borderColor: theme.answer, borderRadius: 8, background: v.time === t ? theme.answer : "transparent", color: v.time === t ? theme.background : theme.answer }}>
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SignatureInput({ value, onChange, theme }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * ref.current!.width, y: ((e.clientY - r.top) / r.height) * ref.current!.height };
  };
  useEffect(() => {
    if (typeof value === "string" && value && ref.current) {
      const img = new Image();
      img.onload = () => ref.current?.getContext("2d")?.drawImage(img, 0, 0);
      img.src = value;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="max-w-xl">
      <canvas
        ref={ref}
        width={800}
        height={300}
        className="w-full touch-none border-2 border-dashed bg-white/90"
        style={{ borderColor: theme.answer, borderRadius: 12, cursor: "crosshair" }}
        onPointerDown={(e) => {
          drawing.current = true;
          const c = ref.current!.getContext("2d")!;
          const { x, y } = pos(e);
          c.lineWidth = 4; c.lineCap = "round"; c.strokeStyle = "#111";
          c.beginPath(); c.moveTo(x, y);
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const c = ref.current!.getContext("2d")!;
          const { x, y } = pos(e);
          c.lineTo(x, y); c.stroke();
        }}
        onPointerUp={() => {
          drawing.current = false;
          onChange(ref.current!.toDataURL("image/png"));
        }}
      />
      <button
        type="button"
        className="mt-2 text-[14px] underline opacity-80"
        style={{ color: theme.answer }}
        onClick={() => {
          ref.current?.getContext("2d")?.clearRect(0, 0, 800, 300);
          onChange(undefined);
        }}
      >
        Clear
      </button>
    </div>
  );
}

/** Record a short audio or video answer in the browser (MediaRecorder). Stored as a small data URL. */
function RecordInput({ field, value, onChange, theme }: Props) {
  const mode = field.recordMode ?? "both";
  const limit = Math.min(Math.max(field.maxSeconds ?? 30, 5), 60);
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : undefined) as Record<string, string> | undefined;
  const [kind, setKind] = useState<"audio" | "video">(mode === "audio" ? "audio" : "video");
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const live = useRef<HTMLVideoElement>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTracks = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; if (timer.current) clearInterval(timer.current); };
  useEffect(() => stopTracks, []);

  const start = async () => {
    setErr("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) return setErr("Recording isn't supported in this browser.");
    try {
      const s = await navigator.mediaDevices.getUserMedia(kind === "video" ? { audio: true, video: { width: 640, height: 480 } } : { audio: true });
      stream.current = s;
      if (live.current && kind === "video") { live.current.srcObject = s; void live.current.play().catch(() => {}); }
      const r = new MediaRecorder(s, { videoBitsPerSecond: 400_000, audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      let elapsed = 0;
      r.onstop = async () => {
        stopTracks();
        setRec(false);
        const blob = new Blob(chunks, { type: r.mimeType || (kind === "video" ? "video/webm" : "audio/webm") });
        if (blob.size > 3 * 1024 * 1024) return setErr("That recording is too large. Try a shorter one.");
        const dataUrl = await new Promise<string>((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.readAsDataURL(blob); });
        onChange({ kind, dataUrl, seconds: String(Math.max(1, elapsed)) });
      };
      recorder.current = r;
      r.start();
      setRec(true);
      setSecs(0);
      timer.current = setInterval(() => {
        elapsed += 1;
        setSecs(elapsed);
        if (elapsed >= limit && r.state === "recording") r.stop();
      }, 1000);
    } catch {
      stopTracks();
      setErr("Couldn't access your microphone or camera. Check the browser permission and try again.");
    }
  };
  const stop = () => { if (recorder.current?.state === "recording") recorder.current.stop(); };
  const border = { borderColor: `${theme.answer}66`, color: theme.answer };

  return (
    <div className="max-w-md">
      {v?.dataUrl ? (
        <div>
          {v.kind === "video"
            ? <video src={v.dataUrl} controls className="w-full rounded-xl bg-black" aria-label="Your recorded video" />
            : <audio src={v.dataUrl} controls className="w-full" aria-label="Your recorded audio" />}
          <button type="button" onClick={() => onChange(undefined)} className="mt-3 rounded-lg border px-4 py-2 text-[15px] hover:opacity-80" style={border}>Record again</button>
        </div>
      ) : (
        <div>
          {mode === "both" && !rec && (
            <div className="mb-3 inline-flex overflow-hidden rounded-lg border text-[15px]" style={border}>
              {(["video", "audio"] as const).map((k) => (
                <button key={k} type="button" onClick={() => setKind(k)} aria-pressed={kind === k} className="px-4 py-2" style={kind === k ? { background: `${theme.answer}26` } : undefined}>{k === "video" ? "Video" : "Audio"}</button>
              ))}
            </div>
          )}
          {kind === "video" && <video ref={live} muted playsInline className={rec ? "mb-3 w-full rounded-xl bg-black" : "hidden"} />}
          <div className="flex items-center gap-3">
            {!rec ? (
              <button type="button" onClick={start} className="flex items-center gap-2 rounded-xl border-2 px-5 py-3 text-[17px] hover:opacity-80" style={border}>
                {kind === "video" ? <VideoIcon size={20} /> : <Mic size={20} />} Record {kind}
              </button>
            ) : (
              <button type="button" onClick={stop} className="flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-[17px] text-white"><Square size={18} fill="currentColor" /> Stop · {secs}s / {limit}s</button>
            )}
          </div>
          <p className="mt-2 text-[13px] opacity-60" style={{ color: theme.answer }}>Up to {limit} seconds.</p>
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-[14px] text-red-400">{err}</p>}
    </div>
  );
}

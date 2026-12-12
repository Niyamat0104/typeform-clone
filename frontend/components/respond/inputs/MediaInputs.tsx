"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Upload, Video as VideoIcon } from "lucide-react";
import { fileToDataUrl } from "@/components/ui/ui";
import type { Props } from "./shared";

export function FileInput({ field, value, onChange, theme }: Props) {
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

export function SignatureInput({ value, onChange, theme }: Props) {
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
export function RecordInput({ field, value, onChange, theme }: Props) {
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

"use client";

import { useState } from "react";
import { Image as ImageIcon, Trash2, Video } from "lucide-react";
import type { Media, MediaLayout } from "@/lib/types";
import { GALLERY } from "@/lib/themes";
import { Label, cn, fileToDataUrl, inputCls } from "@/components/ui/ui";

const LAYOUTS: { id: MediaLayout; label: string; icon: string }[] = [
  { id: "stack", label: "Stack", icon: "▭\n▬" },
  { id: "split-left", label: "Split left", icon: "◧" },
  { id: "split-right", label: "Split right", icon: "◨" },
  { id: "float-left", label: "Float left", icon: "▣▭" },
  { id: "float-right", label: "Float right", icon: "▭▣" },
  { id: "wallpaper", label: "Wallpaper", icon: "▩" },
];

export function MediaControl({ media, onChange }: { media?: Media; onChange: (m?: Media) => void }) {
  const [tab, setTab] = useState<"image" | "video">(media?.kind ?? "image");
  const [err, setErr] = useState("");
  const [url, setUrl] = useState(media?.kind === "video" ? media.src : "");

  const set = (kind: Media["kind"], src: string) => onChange({ kind, src, layout: media?.layout ?? "split-right" });
  const upload = async (file: File | undefined, kind: Media["kind"]) => {
    if (!file) return;
    try {
      setErr("");
      set(kind, await fileToDataUrl(file, kind === "video" ? 3 : 1.5));
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex rounded-lg bg-lilac p-0.5">
        {(["image", "video"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-[13px]", tab === k ? "bg-surface font-medium shadow-sm" : "text-ink/60")}>
            {k === "image" ? <ImageIcon size={14} /> : <Video size={14} />} {k === "image" ? "Image" : "Video"}
          </button>
        ))}
      </div>

      {tab === "image" ? (
        <>
          <label className="block cursor-pointer rounded-lg border border-dashed border-line px-3 py-3 text-center text-[13px] text-ink/60 hover:bg-lilac">
            Upload an image (max 1.5 MB)
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "image")} />
          </label>
          <div>
            <Label>Gallery</Label>
            <div className="grid grid-cols-3 gap-2">
              {GALLERY.map((g) => (
                <button key={g.id} aria-label={g.name} onClick={() => set("image", g.src)} className={cn("aspect-[4/3] overflow-hidden rounded-md ring-offset-1", media?.src === g.src && "ring-2 ring-plum-600")}>
                  <img src={g.src} alt={g.name} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <p className="text-[12px] text-ink/55">Ask on camera instead of with text: paste a YouTube/Vimeo link or a video URL, or upload a short clip (max 3 MB).</p>
          <div className="flex gap-2">
            <input className={inputCls} placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button onClick={() => url && set("video", url)} className="rounded-lg bg-plum-600 px-3 text-[13px] text-white">Add</button>
          </div>
          <label className="block cursor-pointer rounded-lg border border-dashed border-line px-3 py-3 text-center text-[13px] text-ink/60 hover:bg-lilac">
            Upload a video
            <input type="file" accept="video/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "video")} />
          </label>
        </>
      )}
      {err && <p className="text-[12px] text-red-600">{err}</p>}

      {media && (
        <>
          <div>
            <Label>Layout</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {LAYOUTS.map((l) => (
                <button key={l.id} onClick={() => onChange({ ...media, layout: l.id })}
                  className={cn("rounded-md border px-1 py-1.5 text-[11px]", media.layout === l.id ? "border-plum-600 bg-lilac text-plum-600" : "border-line text-ink/60 hover:bg-lilac")}>
                  <span className="block text-[16px] leading-tight">{l.icon.split("\n")[0]}</span>{l.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[12px] text-ink/50">On mobile, side layouts stack automatically, so check both desktop and mobile in the canvas toggle.</p>
          </div>
          <button onClick={() => onChange(undefined)} className="flex items-center gap-1.5 text-[13px] text-red-600"><Trash2 size={14} /> Remove media</button>
        </>
      )}
    </div>
  );
}

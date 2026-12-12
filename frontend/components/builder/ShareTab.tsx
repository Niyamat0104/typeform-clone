"use client";

import { useState } from "react";
import { Check, ChevronDown, Code2, Copy, ExternalLink, Link2, Mail, Share2 } from "lucide-react";
import { useForm } from "@/lib/useForm";
import { useStore } from "@/lib/store";
import { Button, Label, cn, copyText, inputCls } from "@/components/ui/ui";
import type { Form } from "@/lib/types";

const EMBEDS: { id: Form["share"]["embedType"]; label: string; hint: string }[] = [
  { id: "standard", label: "Standard", hint: "Inline in your page" },
  { id: "fullpage", label: "Full page", hint: "Takes over the whole page" },
  { id: "popup", label: "Popup", hint: "Opens in a modal on click" },
  { id: "slider", label: "Slider", hint: "Slides in from the right" },
  { id: "popover", label: "Popover", hint: "Floating launcher" },
  { id: "sidetab", label: "Side tab", hint: "Tab pinned to the edge" },
];

function Card({ icon: Icon, title, body, children }: { icon: typeof Link2; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lilac text-plum-600"><Icon size={18} /></span>
        <div><h3 className="font-semibold">{title}</h3><p className="text-[13px] text-ink/55">{body}</p></div></div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button size="sm" variant={done ? "secondary" : "primary"} onClick={() => { copyText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check size={14} /> : <Copy size={14} />} {done ? "Copied" : label}
    </Button>
  );
}

export function ShareTab({ id }: { id: string }) {
  const { form, update } = useForm(id);
  const [all, setAll] = useState(false);
  const [mode, setMode] = useState<"link" | "email" | "website">("link");
  const [launch, setLaunch] = useState(false);
  const setSlug = useStore((st) => st.setSlug);
  const [draft, setDraft] = useState<string | null>(null);
  const [slugMsg, setSlugMsg] = useState<{ ok: boolean; text: string } | null>(null);
  if (!form) return null;
  const sh = form.share;
  const origin = typeof window !== "undefined" ? location.origin : "";
  const url = `${origin}/f/${sh.slug}`;
  const q = sh.hideHeaders ? "?embed=1&hide=1" : "?embed=1";

  const snippet = (() => {
    switch (sh.embedType) {
      case "standard":
        return `<iframe src="${url}${q}" title="${form.title}" style="width:${sh.width}%;height:${sh.height}px;border:0;border-radius:12px;opacity:${sh.opacity / 100}" allow="microphone; camera"></iframe>`;
      case "fullpage":
        return `<iframe src="${url}${q}" title="${form.title}" style="position:fixed;inset:0;width:100vw;height:100vh;border:0"></iframe>`;
      case "sidetab":
        return `<script src="${origin}/embed.js" data-askly-form="${url}" data-askly-type="sidetab" data-askly-label="${sh.buttonText}"></script>`;
      default:
        return `<button data-askly-form="${url}" data-askly-type="${sh.embedType}">${sh.buttonText}</button>\n<script src="${origin}/embed.js"></script>`;
    }
  })();
  const emailHtml = `<a href="${url}" style="display:inline-block;background:${form.theme.button};color:${form.theme.buttonText};padding:12px 22px;border-radius:8px;font-family:Helvetica,Arial,sans-serif;font-size:16px;text-decoration:none">${sh.buttonText || "Start the form"}</a>`;
  const enc = encodeURIComponent;
  const socials = [
    ["X / Twitter", `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(form.title)}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`],
    ["WhatsApp", `https://wa.me/?text=${enc(form.title + " " + url)}`],
  ];

  return (
    <div className="h-full overflow-y-auto bg-paper px-4 py-8">
      <div className="mx-auto max-w-5xl">
        {form.status !== "published" ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-lilac px-5 py-4">
            <p className="text-[14px] text-ink/75">This form is a draft, so the link below won&apos;t open for respondents until you publish it.</p>
            <Button size="sm" onClick={() => update((f) => { f.status = "published"; })}>Publish</Button>
          </div>
        ) : (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4">
            <p className="flex items-center gap-2 text-[14px] text-ink/75"><span className="h-2 w-2 rounded-full bg-emerald-500" /> This form is live. Anyone with the link can fill it in.</p>
            <Button size="sm" variant="secondary" onClick={() => update((f) => { f.status = "draft"; })}>Unpublish</Button>
          </div>
        )}
        <h1 className="text-[26px] font-bold">Your form is live 🎉</h1>
        <p className="mt-1 text-ink/60">Share it with the world. Responses show up in the Results tab.</p>

        {!all ? (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <Card icon={Link2} title="Share the link" body="Send it anywhere">
              <input readOnly aria-label="Public link" value={url} className={cn(inputCls, "mb-3 text-[13px]")} onFocus={(e) => e.target.select()} />
              <div className="flex gap-2"><CopyBtn text={url} label="Copy link" /><a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[13px] hover:bg-lilac"><ExternalLink size={14} /> Open</a></div>
            </Card>
            <Card icon={Mail} title="Embed in an email" body="A button that opens your form">
              <div className="mb-3 rounded-lg bg-lilac p-4 text-center" dangerouslySetInnerHTML={{ __html: emailHtml }} />
              <CopyBtn text={emailHtml} label="Copy HTML" />
            </Card>
            <Card icon={Code2} title="Embed on your website" body="Paste one snippet into your page">
              <pre className="mb-3 max-h-24 overflow-auto rounded-lg bg-ink p-3 text-[11px] leading-snug text-lime">{snippet}</pre>
              <CopyBtn text={snippet} label="Copy code" />
            </Card>
          </div>
        ) : null}

        <button onClick={() => setAll((v) => !v)} className="mt-6 flex items-center gap-2 text-[14px] font-medium text-plum-600">
          <Share2 size={16} /> {all ? "Back to simple view" : "See all sharing options"} <ChevronDown size={15} className={cn("transition", all && "rotate-180")} />
        </button>

        {all && (
          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="min-w-0 rounded-2xl border border-line bg-surface">
              <div className="flex border-b border-line">
                {([["link", "Link", Link2], ["email", "Email", Mail], ["website", "Website", Code2]] as const).map(([k, l, Ic]) => (
                  <button key={k} onClick={() => setMode(k)} className={cn("flex items-center gap-2 border-b-2 px-5 py-3 text-[14px]", mode === k ? "border-plum-600 font-medium text-plum-600" : "border-transparent text-ink/60")}><Ic size={15} />{l}</button>
                ))}
              </div>
              <div className="p-5">
                {mode === "link" && (
                  <div className="space-y-5">
                    <div><Label>Public link</Label><div className="flex gap-2"><input readOnly value={url} aria-label="Public link" className={inputCls} onFocus={(e) => e.target.select()} /><CopyBtn text={url} /></div></div>
                    {form.hiddenFields.length > 0 && <div><Label>With URL parameters</Label><code className="block break-all rounded-lg bg-lilac p-3 text-[12px]">{url}?{form.hiddenFields.map((h) => `${h}=value`).join("&")}</code></div>}
                    <div><Label>Share on</Label><div className="flex flex-wrap gap-2">{socials.map(([n, h]) => <a key={n} href={h} target="_blank" rel="noreferrer" className="rounded-lg border border-line px-3 py-1.5 text-[13px] hover:bg-lilac">{n}</a>)}</div></div>
                  </div>
                )}
                {mode === "email" && (
                  <div className="space-y-4">
                    <p className="text-[14px] text-ink/60">Paste this button into any email editor that supports HTML, or just use the link.</p>
                    <div className="rounded-xl bg-lilac p-8 text-center" dangerouslySetInnerHTML={{ __html: emailHtml }} />
                    <div className="flex items-center gap-2"><CopyBtn text={emailHtml} label="Copy HTML" /><CopyBtn text={url} label="Copy link only" /></div>
                    <div><Label>Button text</Label><input className={inputCls} value={sh.buttonText} onChange={(e) => update((f) => { f.share.buttonText = e.target.value; })} /></div>
                  </div>
                )}
                {mode === "website" && (
                  <div className="space-y-4">
                    <div className="grid gap-2 sm:grid-cols-3">
                      {EMBEDS.map((e) => (
                        <button key={e.id} onClick={() => update((f) => { f.share.embedType = e.id; })} className={cn("rounded-xl border p-3 text-left", sh.embedType === e.id ? "border-plum-600 bg-lilac" : "border-line hover:bg-lilac/50")}>
                          <span className="block text-[14px] font-medium">{e.label}</span><span className="text-[12px] text-ink/55">{e.hint}</span>
                        </button>
                      ))}
                    </div>
                    <div className="relative">
                      <pre className="overflow-x-auto rounded-xl bg-ink p-4 pr-24 text-[12px] leading-relaxed text-lime">{snippet}</pre>
                      <div className="absolute right-3 top-3"><CopyBtn text={snippet} label="Copy" /></div>
                    </div>
                    <div>
                      <Label>Live preview</Label>
                      {sh.embedType === "standard" || sh.embedType === "fullpage" ? (
                        <div className="overflow-hidden rounded-xl border border-line bg-paper p-3">
                          <iframe title="Embed preview" src={`/f/${sh.slug}${q.replace("embed=1", "embed=1&preview=1")}`} style={{ width: sh.embedType === "fullpage" ? "100%" : `${sh.width}%`, height: sh.embedType === "fullpage" ? 420 : Math.min(sh.height, 460), border: 0, borderRadius: 12, opacity: sh.opacity / 100 }} />
                        </div>
                      ) : (
                        <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-xl border border-line bg-paper">
                          {sh.embedType === "sidetab" ? <button onClick={() => setLaunch(true)} className="absolute right-0 top-1/2 origin-bottom-right -translate-y-1/2 -rotate-90 rounded-t-lg bg-plum-600 px-4 py-2 text-[14px] font-semibold text-white">{sh.buttonText}</button>
                            : <Button onClick={() => setLaunch(true)}>{sh.buttonText}</Button>}
                          {launch && (
                            <div className={cn("absolute inset-0 z-10 flex bg-black/50", sh.embedType === "slider" || sh.embedType === "sidetab" ? "justify-end" : "items-center justify-center p-4")}>
                              <div className={cn("relative bg-surface", sh.embedType === "slider" || sh.embedType === "sidetab" ? "h-full w-2/3" : "h-full w-full overflow-hidden rounded-xl")}>
                                <button aria-label="Close preview" onClick={() => setLaunch(false)} className="absolute right-2 top-2 z-10 h-8 w-8 rounded-full bg-surface/90 text-xl shadow">×</button>
                                <iframe title="Popup preview" src={`/f/${sh.slug}?embed=1&preview=1`} className="h-full w-full border-0" />
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <aside className="space-y-5 rounded-2xl border border-line bg-surface p-5" aria-label="Customize">
              <h3 className="font-semibold">Customize</h3>
              <div>
                <Label>Custom link ending</Label>
                <div className="flex items-center rounded-lg border border-line text-[13px] focus-within:border-plum-500">
                  <span className="whitespace-nowrap pl-3 text-ink/45">/f/</span>
                  <input aria-label="Custom link ending" value={draft ?? sh.slug} onChange={(e) => { setDraft(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40)); setSlugMsg(null); }} className="w-full bg-transparent px-1 py-2 outline-none" />
                  <button
                    disabled={draft === null || draft === sh.slug || draft.length < 3}
                    onClick={async () => {
                      try { await setSlug(form.id, draft!); setDraft(null); setSlugMsg({ ok: true, text: "Link updated" }); }
                      catch (e) { setSlugMsg({ ok: false, text: e instanceof Error ? e.message : "Couldn't save" }); }
                    }}
                    className="mr-1 rounded-md bg-plum-600 px-2.5 py-1 text-[12px] font-medium text-white disabled:opacity-40"
                  >Save</button>
                </div>
                {slugMsg && <p role="status" className={cn("mt-1 text-[12px]", slugMsg.ok ? "text-emerald-600" : "text-red-600")}>{slugMsg.text}</p>}
              </div>
              {mode === "website" && (
                <>
                  {(sh.embedType === "standard") && (
                    <div className="grid grid-cols-2 gap-3">
                      <div><Label>Width (%)</Label><input type="number" min={20} max={100} className={inputCls} value={sh.width} onChange={(e) => update((f) => { f.share.width = Number(e.target.value) || 100; })} /></div>
                      <div><Label>Height (px)</Label><input type="number" min={200} className={inputCls} value={sh.height} onChange={(e) => update((f) => { f.share.height = Number(e.target.value) || 500; })} /></div>
                    </div>
                  )}
                  {["popup", "slider", "popover", "sidetab"].includes(sh.embedType) && (
                    <div><Label>Button text</Label><input className={inputCls} value={sh.buttonText} onChange={(e) => update((f) => { f.share.buttonText = e.target.value; })} /></div>
                  )}
                  <div><Label>Opacity ({sh.opacity}%)</Label><input type="range" min={30} max={100} value={sh.opacity} onChange={(e) => update((f) => { f.share.opacity = Number(e.target.value); })} className="w-full accent-plum-600" /></div>
                  <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" checked={sh.hideHeaders} onChange={(e) => update((f) => { f.share.hideHeaders = e.target.checked; })} /> Hide headers (compact embed)</label>
                </>
              )}
              <p className="text-[12px] text-ink/50">Demo note: forms live in this browser&apos;s storage, so links resolve here.</p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

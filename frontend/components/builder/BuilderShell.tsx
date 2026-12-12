"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Link2, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { SaveIndicator, SyncToast } from "@/components/app/SyncStatus";
import { useForm } from "@/lib/useForm";
import { Button, Chip, Modal, cn, copyText } from "@/components/ui/ui";

export function BuilderShell({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const status = useBoot();
  const router = useRouter();
  const path = usePathname();
  const user = useStore((s) => s.user);
  const { form, update } = useForm(id);
  const [copied, setCopied] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "ready" && user && !user.onboardingCompletedAt) router.replace("/onboarding");
  }, [status, user, router]);

  if (status !== "ready") return <div className="min-h-screen bg-paper" />;
  if (!form)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper">
        <p className="text-lg font-semibold">Form not found</p>
        <Link href="/forms" className="text-plum-600 underline">Back to your workspace</Link>
      </div>
    );

  const published = form.status === "published";
  const tabs = [
    { key: "create", label: "Create" },
    { key: "connect", label: "Connect" },
    ...(published ? [{ key: "share", label: "Share" }, { key: "results", label: "Results" }] : []),
  ];
  const active = path.split("/")[3];
  const url = typeof window !== "undefined" ? `${location.origin}/f/${form.share.slug}` : "";

  const publish = () => {
    update((f) => { f.status = "published"; });
    setPublishOpen(false);
    router.push(`/forms/${id}/share`);
  };

  return (
    <div className="flex h-screen flex-col bg-paper">
      <header className="relative z-40 grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-line bg-white px-3 md:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/forms" aria-label="Back to workspace" className="rounded-lg p-2 text-ink/60 hover:bg-lilac"><ArrowLeft size={18} /></Link>
          <input
            aria-label="Form name"
            value={form.title}
            onChange={(e) => update((f) => { f.title = e.target.value; })}
            className="min-w-0 max-w-[260px] truncate rounded-md bg-transparent px-2 py-1 text-[15px] font-semibold outline-none hover:bg-lilac focus:bg-lilac"
          />
          <Chip tone={published ? "green" : "gray"}>{published ? "Published" : "Draft"}</Chip>
        </div>
        <nav className="flex h-full items-stretch">
          {tabs.map((t) => (
            <Link key={t.key} href={`/forms/${id}/${t.key}`}
              className={cn("flex items-center border-b-2 px-4 text-[14px] font-medium", active === t.key ? "border-plum-600 text-plum-600" : "border-transparent text-ink/60 hover:text-ink")}>
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-end gap-2">
          <SaveIndicator />
          {published && (
            <button
              onClick={() => { copyText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] text-ink/70 hover:bg-lilac"
              title={url} aria-label="Copy public link"
            >
              {copied ? <Check size={16} className="text-emerald-600" /> : <Link2 size={16} />}
              <span className="hidden lg:inline">{copied ? "Copied" : "Public link"}</span>
            </button>
          )}
          <a href={`/f/${form.share.slug}?preview=1`} target="_blank" rel="noreferrer" aria-label="Preview form"
            className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-[13px] font-medium hover:bg-lilac">
            <Play size={14} fill="currentColor" /> <span className="hidden md:inline">Preview</span>
          </a>
          {published ? (
            <Button size="sm" onClick={() => router.push(`/forms/${id}/share`)}>Share</Button>
          ) : (
            <Button size="sm" onClick={() => setPublishOpen(true)}>Share</Button>
          )}
        </div>
      </header>
      <div className="min-h-0 flex-1">{children}</div>
      <SyncToast />

      <Modal open={publishOpen} onClose={() => setPublishOpen(false)} title="Publish your form" width="max-w-md"
        footer={<><Button variant="secondary" onClick={() => setPublishOpen(false)}>Not yet</Button><Button onClick={publish}>Publish</Button></>}>
        <p className="text-[14px] text-ink/70">
          Publishing makes your form live at its public link. You&apos;ll get two new tabs: <b>Share</b> for links and embeds, and <b>Results</b> for responses.
        </p>
        <p className="mt-3 break-all rounded-lg bg-lilac px-3 py-2 text-[13px] text-plum-600">{url}</p>
      </Modal>
    </div>
  );
}

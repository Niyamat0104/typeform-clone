"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { SyncToast } from "@/components/app/SyncStatus";
import { BuilderHeader } from "./BuilderHeader";
import { useForm } from "@/lib/useForm";
import { Button, Modal, copyText } from "@/components/ui/ui";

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
  const active = path.split("/")[3];
  const url = typeof window !== "undefined" ? `${location.origin}/f/${form.share.slug}` : "";

  const publish = () => {
    update((f) => { f.status = "published"; });
    setPublishOpen(false);
    router.push(`/forms/${id}/share`);
  };

  return (
    <div className="flex h-screen flex-col bg-paper">
      <BuilderHeader
        id={id} form={form} update={update} active={active} copied={copied}
        onCopy={() => { copyText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        onShare={() => (published ? router.push(`/forms/${id}/share`) : setPublishOpen(true))}
      />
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

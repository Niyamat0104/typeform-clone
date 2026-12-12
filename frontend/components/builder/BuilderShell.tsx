"use client";

import { PageLoader } from "@/components/ui/PageLoader";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { SyncToast } from "@/components/app/SyncStatus";
import { PublishCelebration } from "@/components/app/PublishCelebration";
import { BuilderHeader } from "./BuilderHeader";
import { useForm } from "@/lib/useForm";
import { copyText } from "@/components/ui/ui";

export function BuilderShell({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const status = useBoot();
  const router = useRouter();
  const path = usePathname();
  const user = useStore((s) => s.user);
  const { form, update } = useForm(id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "ready" && user && !user.onboardingCompletedAt) router.replace("/onboarding");
  }, [status, user, router]);

  if (status !== "ready") return <PageLoader />;
  if (!form)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper">
        <p className="text-lg font-semibold">Form not found</p>
        <Link href="/forms" className="text-plum-600 underline">Back to your workspace</Link>
      </div>
    );

  const active = path.split("/")[3];
  const url = typeof window !== "undefined" ? `${location.origin}/f/${form.share.slug}` : "";


  return (
    <div className="flex h-screen flex-col bg-paper">
      <BuilderHeader
        id={id} form={form} update={update} active={active} copied={copied}
        onCopy={() => { copyText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
        onShare={() => router.push(`/forms/${id}/share`)}
      />
      <div className="min-h-0 flex-1">{children}</div>
      <SyncToast />
      <PublishCelebration />

    </div>
  );
}

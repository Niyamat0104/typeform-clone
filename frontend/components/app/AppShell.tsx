"use client";

import { PageLoader } from "@/components/ui/PageLoader";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { AppTopBar } from "./AppTopBar";
import { AppNav } from "./AppNav";
import { StartHeader } from "./StartHeader";
import { SyncToast } from "./SyncStatus";
import { PublishCelebration } from "./PublishCelebration";

/** Signed-in frame: session guard + top bar + section tabs. Pages render their own body. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const status = useBoot();
  const router = useRouter();
  const user = useStore((s) => s.user);
  const path = usePathname();

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "ready" && user && !user.onboardingCompletedAt) router.replace("/onboarding");
  }, [status, user, router]);

  if (status !== "ready" || !user || !user.onboardingCompletedAt) return <PageLoader />;

  if (path === "/forms/create")
    return (
      <div className="flex min-h-screen flex-col bg-surface">
        <StartHeader />
        <main className="flex min-h-0 flex-1 flex-col px-4 pb-4 md:px-5">{children}</main>
        <SyncToast />
      </div>
    );

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <AppTopBar />
      <AppNav />
      <main className="min-w-0 flex-1 px-4 pb-4 md:px-5">{children}</main>
      <SyncToast />
      <PublishCelebration />
    </div>
  );
}

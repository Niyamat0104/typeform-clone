"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { AppTopBar } from "./AppTopBar";
import { AppNav } from "./AppNav";
import { SyncToast } from "./SyncStatus";

/** Signed-in frame: session guard + top bar + section tabs. Pages render their own body. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const status = useBoot();
  const router = useRouter();
  const user = useStore((s) => s.user);

  useEffect(() => {
    if (status === "anon") router.replace("/login");
    else if (status === "ready" && user && !user.onboardingCompletedAt) router.replace("/onboarding");
  }, [status, user, router]);

  if (status !== "ready" || !user || !user.onboardingCompletedAt) return <div className="min-h-screen bg-paper" />;

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <AppTopBar />
      <AppNav />
      <main className="min-w-0 flex-1 px-4 py-4 md:px-6">{children}</main>
      <SyncToast />
    </div>
  );
}

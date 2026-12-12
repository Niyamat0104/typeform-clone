"use client";

import Link from "next/link";
import { Logo } from "./Logo";
import { useStore } from "@/lib/store";
import { useBoot } from "@/lib/useSession";
import { ColorModeToggle } from "@/components/ui/ColorMode";

/** Slim dark bar: logo on the left; Log in / Sign up, or the signed-in user's name, on the right. */
export function Navbar() {
  const status = useBoot();
  const user = useStore((s) => s.user);
  const signedIn = status === "ready" && !!user;
  const initials = user?.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <header className="sticky top-0 z-50 bg-night text-white">
      <div className="mx-auto flex h-[84px] max-w-[1280px] items-center justify-between px-6 md:px-12">
        <Link href="/" aria-label="Formora home"><Logo /></Link>
        <div className="flex min-w-[160px] items-center justify-end gap-2">
          <ColorModeToggle className="text-white/85 hover:bg-white/10" />
          {signedIn && user ? (
            <Link href="/forms" aria-label="Open your dashboard" className="flex items-center gap-3 rounded-xl bg-white/10 py-2 pl-2 pr-5 text-[16px] transition hover:bg-white/20">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-orchid text-[13px] font-semibold text-aubergine">{initials}</span>
              <span className="max-w-[160px] truncate">{user.name}</span>
            </Link>
          ) : status === "anon" ? (
            <>
              <Link href="/login" className="px-4 py-2 text-[16px] text-white/85 transition-colors hover:text-white">Log in</Link>
              <Link href="/signup" className="rounded-xl bg-white px-6 py-3 text-[16px] font-medium text-night transition hover:bg-white/90">Sign up</Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}

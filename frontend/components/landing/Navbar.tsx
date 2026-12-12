"use client";

import Link from "next/link";
import { Logo } from "./Logo";

/** Slim dark bar: logo on the left, Log in and Sign up on the right. */
export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-night text-white">
      <div className="mx-auto flex h-[84px] max-w-[1280px] items-center justify-between px-6 md:px-12">
        <Link href="/" aria-label="Askly home"><Logo /></Link>
        <div className="flex items-center gap-2">
          <Link href="/login" className="px-4 py-2 text-[16px] text-white/85 transition-colors hover:text-white">Log in</Link>
          <Link href="/signup" className="rounded-xl bg-white px-6 py-3 text-[16px] font-medium text-night transition hover:bg-white/90">Sign up</Link>
        </div>
      </div>
    </header>
  );
}

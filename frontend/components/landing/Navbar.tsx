"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";

const links = ["Product", "Templates", "Pricing", "Resources"];

export function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-night text-white">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between px-6 md:px-12">
        <div className="flex items-center gap-10">
          <Link href="/" aria-label="Askly home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-7 text-[15px] text-white/75 md:flex">
            {links.map((l) => (
              <a
                key={l}
                href="#"
                className="transition-colors hover:text-white"
              >
                {l}
              </a>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/login"
            className="px-4 py-2 text-[15px] text-white/80 transition-colors hover:text-white"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="rounded-lg bg-white px-5 py-2.5 text-[15px] font-medium text-ink transition hover:bg-white/90"
          >
            Sign up
          </Link>
        </div>

        <button
          className="md:hidden"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 px-6 pb-6 pt-2 md:hidden">
          <nav className="flex flex-col">
            {links.map((l) => (
              <a key={l} href="#" className="py-3 text-lg text-white/85">
                {l}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex gap-3">
            <Link
              href="/login"
              className="flex-1 rounded-lg border border-white/25 py-3 text-center"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="flex-1 rounded-lg bg-white py-3 text-center font-medium text-ink"
            >
              Sign up
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

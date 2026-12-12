"use client";

import Link from "next/link";
import { Reveal } from "./Reveal";
import { useStartHref } from "@/lib/useAuthHref";

export function FinalCTA() {
  const startHref = useStartHref();
  return (
    <section className="bg-paper px-6 py-24 text-center md:py-36">
      <Reveal>
        <h2 className="mx-auto max-w-4xl font-serif text-5xl leading-[1.05] tracking-tight md:text-[88px]">Try the complete platform for forms and workflows</h2>
        <div className="mt-12 flex flex-wrap items-center justify-center gap-6">
          <Link href={startHref} className="rounded-xl bg-night px-8 py-4 text-[18px] font-medium text-white transition hover:-translate-y-0.5 hover:opacity-90">Get started—it&apos;s free</Link>
          <Link href="/signup" className="text-[18px] underline underline-offset-4">Compare plans</Link>
        </div>
      </Reveal>
    </section>
  );
}

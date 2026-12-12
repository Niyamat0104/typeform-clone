"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mic, Send } from "lucide-react";
import { useStartHref } from "@/lib/useAuthHref";

const PROMPT = "Build a lead generation form for my business, FitCo ";

function TypingCard() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => (v >= PROMPT.length + 18 ? 0 : v + 1)), 85);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="flex h-full items-end p-6">
      <div className="w-full rounded-2xl border border-white/20 bg-white/10 p-5 backdrop-blur-md">
        <p className="min-h-[56px] text-[19px] leading-snug text-white">{PROMPT.slice(0, n)}<span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-white" /></p>
        <div className="mt-3 flex items-center justify-between text-white/50"><Mic size={14} /><Send size={14} /></div>
      </div>
    </div>
  );
}

function Cursor({ className }: { className?: string }) {
  return (
    <svg className={className} width="44" height="48" viewBox="0 0 44 48" fill="none" aria-hidden>
      <path d="M4 3l33 15-14 4-5 14L4 3z" fill="#fff" stroke="#262026" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

function ChoicesCard() {
  return (
    <div className="relative flex h-full items-stretch overflow-hidden rounded-[20px] bg-[#5a5118]">
      <div className="flex flex-1 flex-col justify-center px-6 py-8">
        <p className="mb-3 text-[11px] italic text-white/80">FitCo</p>
        <p className="text-[17px] font-semibold leading-tight text-[#f4efc9]">Try similar<br />HIIT classes:</p>
        <div className="mt-4 space-y-2">
          {["Power Hour", "Total Tone", "Cardio Kicks"].map((c) => (
            <div key={c} className="w-[130px] rounded-md border border-[#f4efc9]/60 px-2 py-1.5 text-[12px] text-[#f4efc9]">{c}</div>
          ))}
        </div>
      </div>
      <div className="w-[42%] bg-gradient-to-br from-[#a8a14a] to-[#6b6420]" />
      <motion.div className="absolute" initial={{ x: 40, y: 150 }} animate={{ x: [40, 60, 60, 40], y: [150, 112, 112, 150] }} transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}><Cursor /></motion.div>
    </div>
  );
}

function SignatureCard() {
  return (
    <div className="relative flex h-full flex-col justify-center overflow-hidden rounded-[20px] bg-[#5a5118] px-7 py-8">
      <p className="mb-3 text-[11px] italic text-white/80">FitCo</p>
      <p className="text-[16px] font-semibold text-[#f4efc9]">Sign to confirm you&apos;re in good health</p>
      <div className="mt-4 flex justify-end gap-2 text-[8px] text-[#f4efc9]/70"><span className="rounded bg-[#f4efc9] px-1.5 py-0.5 text-[#5a5118]">Type</span><span>Draw</span><span>Upload</span></div>
      <div className="mt-1 rounded-md bg-white/20 px-3 py-3 text-[10px] text-white/70">Robin Smith</div>
      <div className="mt-3 flex items-center gap-2"><span className="rounded bg-[#c7e24b] px-3 py-1 text-[11px] font-semibold text-[#3a3410]">OK</span></div>
      <motion.div className="absolute" initial={{ x: 20, y: 150 }} animate={{ x: [20, 50, 50, 20], y: [150, 118, 118, 150] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}><Cursor /></motion.div>
    </div>
  );
}

export function Hero() {
  const startHref = useStartHref();
  const cards = [<TypingCard key="a" />, <ChoicesCard key="b" />, <SignatureCard key="c" />];
  return (
    <section className="relative overflow-hidden bg-night px-6 pb-24 pt-10 text-white md:px-12 md:pt-16">
      <motion.div aria-hidden className="pointer-events-none absolute left-1/2 top-[210px] h-[320px] w-[520px] -translate-x-1/2 rounded-full bg-plum-500/45 blur-[90px]"
        animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
      <div className="relative mx-auto max-w-[1280px] text-center">
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} className="text-[14px] font-semibold uppercase tracking-wide text-orchid">AI forms &amp; workflows</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-6 max-w-4xl font-serif text-[56px] leading-[1.02] tracking-tight md:text-[104px]">
          The form is only <span className="bg-gradient-to-r from-white via-orchid to-plum-400 bg-clip-text text-transparent">the beginning</span>
        </motion.h1>
        <motion.p initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }} className="mx-auto mt-8 max-w-xl text-[18px] leading-relaxed text-white/90">
          Collect, analyze, and <span className="text-orchid">act on customer data</span> with the complete platform for AI forms &amp; workflows.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.45 }}>
          <Link href={startHref} className="mt-9 inline-block rounded-xl bg-white px-8 py-4 text-[17px] font-medium text-night transition hover:-translate-y-0.5 hover:shadow-[0_10px_40px_-10px_rgba(228,189,247,.7)]">Get started—it&apos;s free</Link>
        </motion.div>

        <div className="mt-20 grid gap-5 text-left md:grid-cols-3">
          {cards.map((c, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.6 + i * 0.15, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -6 }} className="relative h-[340px] overflow-hidden rounded-[28px] border border-white/10 bg-gradient-to-br from-night-2 to-night p-3 shadow-2xl">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-gradient-to-br from-plum-400/70 to-orchid/50 blur-2xl" />
              <div className="relative h-full">{c}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

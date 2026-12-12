"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Check } from "lucide-react";

type Step =
  | { kind: "email"; q: string }
  | { kind: "choice"; q: string; options: string[] }
  | { kind: "rating"; q: string };

const steps: Step[] = [
  { kind: "email", q: "Where should we send your free class pass?" },
  {
    kind: "choice",
    q: "What do you want to get better at?",
    options: ["Strength", "Mobility", "Endurance"],
  },
  { kind: "rating", q: "How excited are you to get started?" },
];

function DemoForm() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      setDir(1);
      setI((v) => (v + 1) % steps.length);
    }, 3800);
    return () => clearInterval(t);
  }, [paused]);

  const go = (d: number) => {
    setPaused(true);
    setDir(d);
    setI((v) => (v + d + steps.length) % steps.length);
  };

  const s = steps[i];

  return (
    <div className="relative mx-auto grid min-h-[600px] w-full max-w-[1100px] overflow-hidden rounded-[28px] bg-aubergine shadow-2xl md:grid-cols-[1.05fr_1fr]">
      {/* progress bar */}
      <div className="absolute left-0 top-0 z-10 h-1 w-full bg-black/20">
        <motion.div
          className="h-full bg-orchid"
          animate={{ width: `${((i + 1) / steps.length) * 100}%` }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        />
      </div>

      {/* form side */}
      <div className="relative flex flex-col justify-center overflow-hidden px-8 pb-24 pt-28 text-left text-white md:px-14">
        <span className="absolute left-8 top-8 font-serif text-3xl italic md:left-14">
          FitCo
        </span>

        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, y: dir * 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: dir * -40 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="mb-3 flex items-center gap-1 text-sm text-orchid">
              {i + 1} <span aria-hidden>→</span>
            </p>
            <h3 className="max-w-md text-[26px] font-bold leading-tight md:text-[32px]">
              {s.q}
            </h3>

            <div className="mt-8 max-w-md">
              {s.kind === "email" && (
                <div className="border-b border-white/50 pb-2 text-2xl text-white/90">
                  robin@example.com
                  <span className="ml-0.5 inline-block h-6 w-px animate-pulse bg-white align-middle" />
                </div>
              )}

              {s.kind === "choice" && (
                <div className="flex flex-col gap-2.5">
                  {s.options.map((o, idx) => (
                    <div
                      key={o}
                      className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-lg ${
                        idx === 1
                          ? "border-orchid bg-orchid/15"
                          : "border-white/40 bg-white/5"
                      }`}
                    >
                      <span className="grid h-6 w-6 place-items-center rounded border border-white/50 text-xs">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      {o}
                      {idx === 1 && (
                        <Check size={18} className="ml-auto text-orchid" />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {s.kind === "rating" && (
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <div
                      key={n}
                      className={`grid h-12 w-12 place-items-center rounded-md border text-lg ${
                        n === 4
                          ? "border-orchid bg-orchid font-bold text-aubergine"
                          : "border-white/40"
                      }`}
                    >
                      {n}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center gap-3">
              <button className="rounded-md bg-orchid px-6 py-2.5 text-lg font-bold text-aubergine">
                {i === steps.length - 1 ? "Submit" : "OK"}
              </button>
              <span className="hidden text-xs text-white/70 md:inline">
                press <b>Enter ↵</b>
              </span>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* up / down arrows */}
        <div className="absolute bottom-6 right-6 flex overflow-hidden rounded-md bg-orchid text-aubergine">
          <button
            aria-label="Previous question"
            onClick={() => go(-1)}
            className="p-2 hover:bg-black/10"
          >
            <ChevronUp size={18} />
          </button>
          <button
            aria-label="Next question"
            onClick={() => go(1)}
            className="border-l border-aubergine/20 p-2 hover:bg-black/10"
          >
            <ChevronDown size={18} />
          </button>
        </div>
      </div>

      {/* decorative side */}
      <div className="relative hidden overflow-hidden md:block">
        <div className="absolute inset-0 bg-gradient-to-br from-plum-400 via-plum-500 to-[#2a1338]" />
        <div className="absolute -right-10 -top-10 h-72 w-72 rounded-full bg-orchid/40 blur-3xl" />
        <div className="absolute bottom-10 left-10 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute inset-0 grid place-items-center">
          <div className="h-52 w-24 rotate-12 rounded-full bg-orchid/90 shadow-xl" />
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="px-6 pb-16 pt-16 md:px-12 md:pt-24">
      <div className="mx-auto max-w-[1280px] text-center">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-4xl font-serif text-[clamp(44px,7.4vw,96px)] leading-[0.98] tracking-tight"
        >
          Forms people actually enjoy filling out
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="mx-auto mt-6 max-w-xl text-lg text-ink/70 md:text-xl"
        >
          Ask one question at a time, share a link, and collect answers that are
          richer and more complete.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35, duration: 0.6 }}
          className="mt-9 flex flex-wrap items-center justify-center gap-3"
        >
          <Link
            href="/signup"
            className="rounded-xl bg-ink px-7 py-3.5 text-[17px] font-medium text-white transition hover:bg-black"
          >
            Get started, it&apos;s free
          </Link>
          <a
            href="#how-it-works"
            className="rounded-xl border border-line bg-white px-7 py-3.5 text-[17px] font-medium transition hover:border-ink/30"
          >
            See how it works
          </a>
        </motion.div>
        <p className="mt-4 text-sm text-ink/55">No credit card required.</p>

        <div className="mt-14">
          <DemoForm />
        </div>
      </div>
    </section>
  );
}

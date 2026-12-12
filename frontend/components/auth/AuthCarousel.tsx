"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Mic, Pause, Play, Send } from "lucide-react";

const SLIDES = [
  { kicker: "Collect responses", title: "Build with AI and turn responses into customers", prompt: "Build a feedback form for our upcoming launch and nurture positive reviewers to upgrade" },
  { kicker: "Automate follow-up", title: "Turn every answer into the next step", prompt: "Tag everyone who scores us 9 or 10 and email them a thank-you with a referral link" },
  { kicker: "Understand your data", title: "See what your respondents really think", prompt: "Summarize last week's responses and show where people drop off" },
];

/** Looks like someone typing the prompt, then the slide advances. */
function Typed({ text, run }: { text: string; run: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setN((v) => (v < text.length ? v + 1 : v)), 38);
    return () => clearInterval(t);
  }, [text, run]);
  return <>{text.slice(0, n)}<span className="ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[3px] animate-pulse bg-surface/90" /></>;
}

/** Dark rounded panel with three slides, auto-advance, pause, arrows and dots. */
export function AuthCarousel({ heading, footer }: { heading?: string; footer?: React.ReactNode }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setI((v) => (v + 1) % SLIDES.length), 8000);
    return () => clearTimeout(t);
  }, [i, playing]);
  const go = (d: number) => setI((v) => (v + d + SLIDES.length) % SLIDES.length);
  const s = SLIDES[i];

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden rounded-[28px] bg-night px-6 py-10 text-white">
      <div aria-hidden className="pointer-events-none absolute -left-24 top-10 h-72 w-72 animate-[drift_14s_ease-in-out_infinite] rounded-full bg-plum-500/25 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 bottom-10 h-72 w-72 animate-[drift_18s_ease-in-out_infinite_reverse] rounded-full bg-orchid/15 blur-3xl" />
      {heading && <h2 className="relative mb-10 max-w-md text-center text-[26px] font-light leading-snug">{heading}</h2>}

      <div className="relative w-full max-w-[560px] rounded-3xl border border-white/20 bg-surface/[0.04] p-6 backdrop-blur" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.45 }}>
            <p className="text-center text-[15px] text-white/80">{s.kicker}</p>
            <p className="mt-1 text-center text-[20px] font-medium leading-snug">{s.title}</p>
            <div className="mt-6 rounded-2xl bg-gradient-to-br from-plum-500/70 via-plum-600/50 to-orchid/60 p-5">
              <div className="rounded-2xl border border-white/15 bg-black/25 p-4 backdrop-blur-sm">
                <p className="min-h-[72px] text-[17px] leading-snug"><Typed text={s.prompt} run /></p>
                <div className="mt-2 flex items-center justify-between text-white/60"><Mic size={15} /><Send size={15} /></div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="relative mt-8 flex items-center gap-4 text-white/70">
        <button onClick={() => go(-1)} aria-label="Previous slide" className="rounded-full p-1.5 hover:bg-surface/10"><ChevronLeft size={18} /></button>
        <button onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause slideshow" : "Play slideshow"} className="rounded-full p-1.5 hover:bg-surface/10">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        <div className="flex gap-2">
          {SLIDES.map((_, n) => <button key={n} onClick={() => setI(n)} aria-label={`Slide ${n + 1}`} aria-current={n === i} className={`h-2 w-2 rounded-full transition ${n === i ? "bg-surface" : "bg-surface/35 hover:bg-surface/60"}`} />)}
        </div>
        <button onClick={() => go(1)} aria-label="Next slide" className="rounded-full p-1.5 hover:bg-surface/10"><ChevronRight size={18} /></button>
      </div>
      {footer && <div className="relative mt-12 w-full max-w-md text-center">{footer}</div>}
    </div>
  );
}

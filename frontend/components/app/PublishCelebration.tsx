"use client";

import { useEffect, useState } from "react";
import { PUBLISH_EVENT } from "@/lib/celebrate";

const DOTS = Array.from({ length: 18 }, (_, i) => i);

/** Full-screen "your form is live" moment: a tick that turns into a send arrow and flies off, with a burst of dots. */
export function PublishCelebration() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const h = () => { setOn(true); clearTimeout(t); t = setTimeout(() => setOn(false), 3000); };
    window.addEventListener(PUBLISH_EVENT, h);
    return () => { window.removeEventListener(PUBLISH_EVENT, h); clearTimeout(t); };
  }, []);
  if (!on) return null;
  return (
    <div role="status" aria-live="polite" onClick={() => setOn(false)}
      className="pub-backdrop fixed inset-0 z-[100] flex cursor-pointer flex-col items-center justify-center bg-night/60 backdrop-blur-sm">
      <div className="relative h-72 w-72">
        {DOTS.map((i) => (
          <span key={i} className="pub-dot absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full"
            style={{ ["--a" as string]: `${i * 20}deg`, ["--d" as string]: `${i % 2 ? 118 : 150}px`, animationDelay: `${0.95 + (i % 3) * 0.05}s`, background: i % 3 === 0 ? "#e8bffb" : i % 3 === 1 ? "#a35bd0" : "#fff" } as React.CSSProperties} />
        ))}
        <div className="pub-check absolute left-1/2 top-1/2 -ml-14 -mt-14 flex h-28 w-28 items-center justify-center rounded-full bg-orchid">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden>
            <path className="pub-tick" d="M13 29l10 10 20-22" stroke="#3b214e" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="pub-arrow absolute left-1/2 top-1/2 -ml-14 -mt-14 flex h-28 w-28 items-center justify-center">
          <svg width="96" height="96" viewBox="0 0 96 96" fill="none" aria-hidden>
            <path d="M20 14l62 34-62 34 10-34z" stroke="#fff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      <p className="pub-text mt-2 text-[26px] font-semibold text-white">Your form is live</p>
      <p className="pub-text mt-1 text-[15px] text-white/70">Share the link to start collecting responses.</p>
    </div>
  );
}

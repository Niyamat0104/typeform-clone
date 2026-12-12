"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

const STATS = [
  { label: "Workflow", value: 6, suffix: "M+", sub: "automations powered by Formora" },
  { label: "Payments", value: 5, suffix: "M+", sub: "collected with Formora" },
  { label: "Responses", value: 48, suffix: "M+", sub: "collected monthly with Formora" },
];

function Count({ to, suffix }: { to: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const seen = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!seen) return;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / 1400);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [seen, to]);
  return <span ref={ref}>{v}{suffix}</span>;
}

/** Three big numbers on a dark band, counting up when scrolled into view. */
export function Stats() {
  return (
    <section className="relative overflow-hidden bg-night px-6 py-20 text-white md:px-12 md:py-28">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[640px] -translate-x-1/2 rounded-full bg-plum-500/35 blur-[100px]" />
      <div className="relative mx-auto grid max-w-[1280px] gap-5 md:grid-cols-3">
        {STATS.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-60px" }} transition={{ duration: 0.7, delay: i * 0.12 }}
            className="rounded-[28px] border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-9">
            <p className="text-[14px] uppercase tracking-wide text-white/80">{s.label}</p>
            <p className="mt-10 font-serif text-[88px] leading-none md:text-[120px]"><Count to={s.value} suffix={s.suffix} /></p>
            <p className="mt-4 text-[22px]">{s.sub}</p>
          </motion.div>
        ))}
      </div>
      <p className="relative mt-8 text-center text-xs text-white/40">Sample figures for this demo.</p>
    </section>
  );
}

"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

const items = [
  {
    title: "Forms & data enrichment",
    lead: "Generate leads and convert customers with:",
    bullets: [
      "High-converting forms embedded directly on the web",
      "New and existing leads organized in one place",
      "Additional data through built-in enrichment",
    ],
  },
  {
    title: "Analysis & understanding",
    lead: "Understand your audience at a glance with:",
    bullets: [
      "Live summaries for every question",
      "Completion rate and drop-off tracking",
      "Every individual response, in full",
    ],
  },
  {
    title: "Integrations & automation",
    lead: "Connect the tools you already use:",
    bullets: [
      "Send results to your favorite apps",
      "Trigger follow-ups automatically",
      "Webhooks for custom workflows (coming soon)",
    ],
  },
];

function Visual({ index }: { index: number }) {
  if (index === 1) {
    const bars = [78, 54, 36, 22];
    return (
      <div className="w-full max-w-md rounded-3xl border border-plum-400/40 bg-white/5 p-7 backdrop-blur">
        <p className="text-lg text-white/70">What did you like most?</p>
        <div className="mt-5 space-y-4">
          {bars.map((b, i) => (
            <div key={i}>
              <div className="mb-1 flex justify-between text-sm text-white/70">
                <span>Option {String.fromCharCode(65 + i)}</span>
                <span>{b}%</span>
              </div>
              <div className="h-3 rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${b}%` }}
                  transition={{ duration: 0.7, delay: i * 0.08 }}
                  className="h-3 rounded-full bg-plum-400"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (index === 0) {
    return (
      <div className="w-full max-w-md rounded-3xl border border-plum-400/40 bg-white/5 p-7 backdrop-blur">
        <p className="text-lg text-white/70">New lead captured</p>
        <div className="mt-5 space-y-3">
          {["Name", "Email", "Company"].map((f) => (
            <div
              key={f}
              className="rounded-xl border border-white/30 px-4 py-3 text-lg text-white/90"
            >
              {f}
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="w-full max-w-md">
      <div className="rounded-3xl border border-plum-400/40 bg-white/5 p-6">
        <p className="text-lg text-white/60">Start automation when</p>
        <div className="mt-2 rounded-xl border border-white/40 px-4 py-3 text-xl">
          Response is submitted
        </div>
      </div>
      <div className="mx-auto h-10 w-px bg-white/40" />
      <div className="rounded-3xl border border-plum-400/40 bg-white/5 p-6">
        <p className="text-2xl font-medium">Send notification</p>
        <p className="mt-2 text-white/60">To: your team</p>
      </div>
    </div>
  );
}

export function FeatureAccordion() {
  const [open, setOpen] = useState(0);

  return (
    <section className="bg-night px-6 py-20 text-white md:px-12 md:py-28">
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 md:grid-cols-[1.1fr_1fr]">
        <div className="divide-y divide-white/10">
          {items.map((it, i) => {
            const isOpen = open === i;
            return (
              <div key={it.title} className="py-7">
                <button
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-6 text-left"
                >
                  <span className="text-3xl tracking-tight md:text-5xl">
                    {it.title}
                  </span>
                  <ChevronDown
                    className={`shrink-0 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                    size={28}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <p className="pt-8 text-xl font-medium">{it.lead}</p>
                      <ul className="mt-3 list-disc space-y-1.5 pl-8 text-xl text-white/85">
                        {it.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>

        <div className="relative grid min-h-[420px] place-items-center overflow-hidden rounded-[28px] bg-gradient-to-br from-plum-600/60 via-night-2 to-night">
          <Visual index={open === -1 ? 0 : open} key={open} />
        </div>
      </div>
    </section>
  );
}

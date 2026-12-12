"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check } from "lucide-react";

const tabs = [
  {
    id: "acquire",
    label: "Acquire",
    headline: "Turn visitors into leads with forms people actually finish.",
    points: [
      "Embed forms directly on your site",
      "Share with one public link",
      "Capture partial answers too",
    ],
    from: "#3b1f4d",
    to: "#b564d6",
  },
  {
    id: "onboard",
    label: "Onboard",
    headline: "Welcome new customers with a guided, friendly setup.",
    points: [
      "Collect preferences in seconds",
      "Required and optional questions",
      "Thank-you screens that feel personal",
    ],
    from: "#3a2a6b",
    to: "#8a4fb0",
  },
  {
    id: "engage",
    label: "Engage",
    headline: "Ask better questions and get better answers.",
    points: [
      "Ratings, choices, yes/no and more",
      "Keyboard-first for speed",
      "Mobile-ready by default",
    ],
    from: "#7a2d3a",
    to: "#e0788a",
  },
  {
    id: "retain",
    label: "Retain",
    headline: "Listen to customers and act on what you learn.",
    points: [
      "Live response summaries",
      "See every submission in full",
      "Export results to CSV",
    ],
    from: "#1f4a5c",
    to: "#5bb3c9",
  },
];

export function UseCaseTabs() {
  const [active, setActive] = useState(tabs[0].id);
  const t = tabs.find((x) => x.id === active)!;

  return (
    <section id="how-it-works" className="px-6 py-20 md:px-12 md:py-28">
      <div className="mx-auto max-w-[1280px]">
        <h2 className="mx-auto max-w-3xl text-center font-serif text-4xl leading-tight tracking-tight md:text-7xl">
          Collect, analyze, and act on customer data
        </h2>

        <div
          className="no-scrollbar mt-14 flex gap-2 overflow-x-auto border-b border-line"
          role="tablist"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active === tab.id}
              onClick={() => setActive(tab.id)}
              className={`relative px-5 py-4 text-lg transition-colors ${
                active === tab.id
                  ? "font-medium text-ink"
                  : "text-ink/55 hover:text-ink"
              }`}
            >
              {tab.label}
              {active === tab.id && (
                <motion.span
                  layoutId="tab-underline"
                  className="absolute inset-x-0 -bottom-px h-0.5 bg-ink"
                />
              )}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mt-14 grid items-center gap-10 md:grid-cols-2"
          >
            <div>
              <p className="text-3xl font-medium leading-snug md:text-[40px] md:leading-[1.15]">
                {t.headline}
              </p>
              <ul className="mt-8 space-y-3">
                {t.points.map((p) => (
                  <li
                    key={p}
                    className="flex items-center gap-3 text-lg text-ink/75"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-white">
                      <Check size={14} />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>

            <div
              className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[28px]"
              style={{
                background: `linear-gradient(135deg, ${t.from}, ${t.to})`,
              }}
            >
              <div className="w-[78%] rounded-2xl bg-white/95 p-7 text-[#262627] shadow-2xl">
                <p className="text-sm text-[#262627]/50">1 →</p>
                <p className="mt-1 text-2xl font-bold leading-tight">
                  Share your email for a free virtual class
                </p>
                <div className="mt-6 border-b border-[#262627]/30 pb-2 text-lg text-[#262627]/50">
                  name@example.com
                </div>
                <button className="mt-6 rounded-md bg-[#262627] px-5 py-2 font-medium text-white">
                  Submit
                </button>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

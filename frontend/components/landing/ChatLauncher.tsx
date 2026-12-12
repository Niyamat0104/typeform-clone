"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

/** Floating "Ask Aly" pill that greets visitors after a moment, like a site chat widget. */
export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  useEffect(() => { const t = setTimeout(() => setOpen(true), 3500); return () => clearTimeout(t); }, []);
  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 10 }} className="relative w-[290px] rounded-2xl bg-surface p-5 pr-8 text-[16px] leading-snug text-ink shadow-xl ring-1 ring-black/5">
            <button onClick={() => setOpen(false)} aria-label="Close message" className="absolute right-2.5 top-2.5 rounded p-1 text-ink/50 hover:bg-lilac"><X size={14} /></button>
            Hi there! I&apos;m Aly from Formora. Are you exploring how Formora can help you collect and act on customer data?
            <Link href="/signup" className="mt-3 block font-medium text-plum-600 underline">Start building for free</Link>
          </motion.div>
        )}
      </AnimatePresence>
      <button onClick={() => setOpen((v) => !v)} className="rounded-full bg-night px-6 py-3.5 text-[16px] font-medium text-white shadow-lg transition hover:-translate-y-0.5">Ask Aly</button>
    </div>
  );
}

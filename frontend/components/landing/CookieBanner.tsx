"use client";

import { useState } from "react";
import { useHydrated } from "@/lib/store";

const KEY = "formora-cookie-consent";

export function CookieBanner() {
  const hydrated = useHydrated();
  const [dismissed, setDismissed] = useState(false);
  let seen = false;
  if (hydrated) {
    try {
      seen = !!localStorage.getItem(KEY);
    } catch {}
  }
  const show = hydrated && !seen && !dismissed;

  const accept = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setDismissed(true);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-line bg-surface px-6 py-6 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] md:px-12">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-3xl">
          <h3 className="text-2xl">Cookie consent</h3>
          <p className="mt-2 text-ink/70">
            We use cookies to improve your experience. Please accept or manage
            your cookie settings.
          </p>
        </div>
        <div className="flex items-center gap-5">
          <button
            onClick={() => setDismissed(true)}
            className="underline underline-offset-4"
          >
            Cookie settings
          </button>
          <button
            onClick={accept}
            className="rounded-xl bg-[#262627] px-6 py-3 font-medium text-white hover:bg-black dark:bg-plum-600 dark:hover:bg-plum-500"
          >
            Accept all cookies
          </button>
        </div>
      </div>
    </div>
  );
}

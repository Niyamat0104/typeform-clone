"use client";

import { useEffect, useState } from "react";

const KEY = "askly-cookie-consent";

export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setShow(true);
    } catch {
      setShow(true);
    }
  }, []);

  const accept = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-line bg-white px-6 py-6 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] md:px-12">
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
            onClick={() => setShow(false)}
            className="underline underline-offset-4"
          >
            Cookie settings
          </button>
          <button
            onClick={accept}
            className="rounded-xl bg-ink px-6 py-3 font-medium text-white hover:bg-black"
          >
            Accept all cookies
          </button>
        </div>
      </div>
    </div>
  );
}

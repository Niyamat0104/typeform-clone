"use client";

import { useStore } from "./store";

/** Where a "get started" button should go: the dashboard when signed in, otherwise signup. */
export function useStartHref() {
  const signedIn = useStore((s) => s.status === "ready" && !!s.user);
  return signedIn ? "/forms" : "/signup";
}

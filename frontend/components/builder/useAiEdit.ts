"use client";

import { useCallback } from "react";
import type { Form } from "@/lib/types";
import { refineForm } from "@/lib/ai";

/** Runs a plain-language instruction against the form and returns the assistant's reply. */
export function useAiEdit(form: Form | undefined, update: (fn: (f: Form) => void) => void) {
  return useCallback((text: string): string => {
    if (!form) return "";
    const { form: next, message } = refineForm(form, text);
    if (next !== form) update((f) => { Object.assign(f, { pages: next.pages, endings: next.endings, logic: next.logic }); });
    return message;
  }, [form, update]);
}

"use client";

import { useCallback } from "react";
import { useStore } from "./store";
import type { Form } from "./types";

export function useForm(id: string) {
  const form = useStore((s) => s.forms.find((f) => f.id === id));
  const updateForm = useStore((s) => s.updateForm);
  const update = useCallback((fn: (f: Form) => void) => updateForm(id, fn), [id, updateForm]);
  return { form, update };
}

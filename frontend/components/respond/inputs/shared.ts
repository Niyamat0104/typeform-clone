import type { AnswerValue, Field, Theme } from "@/lib/types";

export interface Props {
  field: Field;
  value: AnswerValue;
  onChange: (v: AnswerValue) => void;
  onSubmit: () => void;
  theme: Theme;
  autoFocus?: boolean;
  tr: (key: string, fallback: string) => string;
  error?: string;
}

export const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function shuffleStable<T>(arr: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) | 0;
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

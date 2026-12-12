"use client";

import type { Props } from "./shared";

export function LineInput({ field, value, onChange, theme, autoFocus, tr }: Props) {
  const typeMap: Record<string, string> = { email: "email", phone: "tel", website: "url", number: "number", date: "date", short_text: "text" };
  const ph: Record<string, string> = {
    email: "name@example.com", phone: "+1 555 000 0000", website: "https://", number: "Type a number…", short_text: "Type your answer here…", date: "",
  };
  return (
    <input
      autoFocus={autoFocus}
      type={typeMap[field.type]}
      value={value === undefined ? "" : String(value)}
      min={field.min}
      max={field.max}
      maxLength={field.maxLength}
      placeholder={tr(`${field.id}.placeholder`, field.placeholder ?? ph[field.type])}
      onChange={(e) => onChange(field.type === "number" && e.target.value !== "" ? Number(e.target.value) : e.target.value)}
      className="w-full border-0 border-b-2 bg-transparent py-2 text-[26px] outline-none placeholder:opacity-40 md:text-[30px]"
      style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
      aria-label={field.title}
    />
  );
}

export function LongInput({ field, value, onChange, theme, autoFocus, tr }: Props) {
  return (
    <div>
      <textarea
        autoFocus={autoFocus}
        rows={3}
        value={String(value ?? "")}
        maxLength={field.maxLength}
        placeholder={tr(`${field.id}.placeholder`, field.placeholder ?? "Type your answer here…")}
        onChange={(e) => onChange(e.target.value)}
        className="w-full resize-none border-0 border-b-2 bg-transparent py-2 text-[24px] outline-none placeholder:opacity-40"
        style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
        aria-label={field.title}
      />
      <p className="mt-2 text-[13px] opacity-60">
        Shift ⇧ + Enter ↵ to make a line break
      </p>
    </div>
  );
}

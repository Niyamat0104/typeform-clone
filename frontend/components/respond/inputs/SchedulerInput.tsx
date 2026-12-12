"use client";

import { useMemo } from "react";
import type { Props } from "./shared";

export function SchedulerInput({ field, value, onChange, theme }: Props) {
  const s = field.scheduler;
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const days = useMemo(() => {
    const out: string[] = [];
    const d = new Date();
    while (out.length < 6) {
      d.setDate(d.getDate() + 1);
      if (d.getDay() % 6) out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }, []);
  const times = ["09:00", "10:30", "13:00", "14:30", "16:00"];
  if (s?.provider === "calendly" && s.url) {
    return (
      <div className="max-w-md" style={{ color: theme.answer }}>
        <a href={s.url} target="_blank" rel="noreferrer" className="inline-block rounded-lg border px-4 py-3 text-[18px] underline" style={{ borderColor: theme.answer }}>
          Open Calendly to book a time ↗
        </a>
        <label className="mt-4 flex items-center gap-2 text-[16px]">
          <input type="checkbox" checked={v.booked === "yes"} onChange={(e) => onChange(e.target.checked ? { booked: "yes" } : undefined)} />
          I&apos;ve booked my slot
        </label>
      </div>
    );
  }
  return (
    <div className="max-w-xl" style={{ color: theme.answer }}>
      <p className="mb-2 text-[13px] opacity-70">{s?.durationMin ?? 30}-minute meeting · times shown in your timezone</p>
      <div className="flex flex-wrap gap-2">
        {days.map((d) => (
          <button key={d} type="button" onClick={() => onChange({ ...v, date: d })} className="border px-3 py-2 text-[15px]"
            style={{ borderColor: theme.answer, borderRadius: 8, background: v.date === d ? theme.answer : "transparent", color: v.date === d ? theme.background : theme.answer }}>
            {new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
          </button>
        ))}
      </div>
      {v.date && (
        <div className="mt-4 flex flex-wrap gap-2">
          {times.map((t) => (
            <button key={t} type="button" onClick={() => onChange({ ...v, time: t })} className="border px-3 py-2 text-[15px]"
              style={{ borderColor: theme.answer, borderRadius: 8, background: v.time === t ? theme.answer : "transparent", color: v.time === t ? theme.background : theme.answer }}>
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

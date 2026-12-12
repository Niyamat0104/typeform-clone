"use client";

import { useState } from "react";
import { Heart, Star, ThumbsUp } from "lucide-react";
import type { Props } from "./shared";

export function RatingInput({ field, value, onChange, theme }: Props) {
  const n = field.steps ?? 5;
  const v = Number(value ?? 0);
  const [hover, setHover] = useState(0);
  const Icon = field.shape === "heart" ? Heart : field.shape === "thumb" ? ThumbsUp : Star;
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.title}>
      {Array.from({ length: n }, (_, i) => i + 1).map((i) => {
        const on = i <= (hover || v);
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={v === i}
            aria-label={`${i} of ${n}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(i)}
            className="transition hover:scale-110"
            style={{ color: theme.answer }}
          >
            <Icon size={44} strokeWidth={1.5} fill={on ? theme.answer : "none"} />
          </button>
        );
      })}
    </div>
  );
}

export function ScaleInput({ field, value, onChange, theme }: Props) {
  const nps = field.type === "nps";
  const steps = nps ? 11 : field.steps ?? 10;
  const start = nps ? 0 : field.startAtOne === false ? 0 : 1;
  const nums = Array.from({ length: steps }, (_, i) => i + (nps ? 0 : start));
  const list = nps ? nums : Array.from({ length: steps }, (_, i) => i + start);
  return (
    <div className="max-w-2xl">
      <div className="flex flex-wrap gap-2">
        {list.map((n) => {
          const on = value === n;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              className="flex h-12 w-12 items-center justify-center border text-[18px] font-medium transition hover:scale-105"
              style={{ borderColor: theme.answer, color: on ? theme.background : theme.answer, background: on ? theme.answer : `${theme.answer}14`, borderRadius: 8 }}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[14px] opacity-75" style={{ color: theme.answer }}>
        <span>{field.leftLabel}</span>
        <span>{field.centerLabel}</span>
        <span>{field.rightLabel}</span>
      </div>
    </div>
  );
}

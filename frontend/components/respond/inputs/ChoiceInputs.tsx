"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import type { Props } from "./shared";
import { letters, shuffleStable } from "./shared";

export function ChoiceInput({ field, value, onChange, theme, autoFocus, tr, onSubmit }: Props) {
  const multiple = !!field.multiple && field.type !== "yes_no";
  const choices = useMemo(() => (field.randomize ? shuffleStable(field.choices ?? [], field.id) : field.choices ?? []), [field.choices, field.randomize, field.id]);
  const picked: string[] = Array.isArray(value) ? value : value ? [String(value)] : [];
  const [other, setOther] = useState("");
  const wrap = useRef<HTMLDivElement>(null);

  const toggle = (id: string) => {
    if (multiple) onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    else {
      onChange(id);
      if (field.type !== "picture_choice") setTimeout(onSubmit, 350);
    }
  };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const i = letters.indexOf(e.key.toUpperCase());
      if (e.key.length === 1 && i >= 0 && choices[i] && !e.metaKey && !e.ctrlKey) toggle(choices[i].id);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const pic = field.type === "picture_choice";
  const radius = theme.radius === "full" ? "12px" : theme.radius === "none" ? "0" : theme.radius === "sm" ? "4px" : "8px";
  return (
    <div ref={wrap} className={pic ? "grid grid-cols-2 gap-3 md:grid-cols-3" : "flex max-w-md flex-col gap-2"}>
      {choices.map((c, i) => {
        const on = picked.includes(c.id);
        return (
          <button
            key={c.id}
            autoFocus={autoFocus && i === 0}
            type="button"
            onClick={() => toggle(c.id)}
            className={`group relative flex items-center gap-3 border text-left transition ${pic ? "flex-col overflow-hidden p-0" : "px-3 py-2.5"}`}
            style={{
              borderColor: theme.answer,
              background: on ? `${theme.answer}40` : `${theme.answer}14`,
              color: theme.answer,
              borderRadius: radius,
              borderWidth: on ? 2 : 1,
            }}
          >
            {pic && (
              <div className="aspect-[4/3] w-full bg-black/10">
                {c.image ? <img src={c.image} alt={c.label} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs opacity-60">No image</div>}
              </div>
            )}
            <span className={`flex w-full items-center gap-3 ${pic ? "px-3 pb-3" : ""}`}>
              <span
                className="flex h-6 min-w-6 items-center justify-center border text-[12px] font-semibold"
                style={{ borderColor: theme.answer, borderRadius: "4px", background: on ? theme.answer : "transparent", color: on ? theme.background : theme.answer }}
              >
                {on ? <Check size={14} strokeWidth={3} /> : letters[i]}
              </span>
              <span className="flex-1 text-[18px]">{tr(`${field.id}.choice.${c.id}`, c.label)}</span>
            </span>
          </button>
        );
      })}
      {field.allowOther && !pic && (
        <div className="flex items-center gap-3 border px-3 py-2.5" style={{ borderColor: theme.answer, color: theme.answer, borderRadius: radius, background: `${theme.answer}14` }}>
          <span className="flex h-6 min-w-6 items-center justify-center rounded border text-[12px] font-semibold" style={{ borderColor: theme.answer }}>
            {letters[choices.length]}
          </span>
          <input
            value={other}
            placeholder="Other"
            onChange={(e) => {
              setOther(e.target.value);
              const rest = picked.filter((x) => !x.startsWith("other:"));
              const val = e.target.value ? [...(multiple ? rest : []), `other:${e.target.value}`] : rest;
              onChange(multiple ? val : val[0]);
            }}
            className="w-full bg-transparent text-[18px] outline-none placeholder:opacity-60"
          />
        </div>
      )}
    </div>
  );
}

export function DropdownInput({ field, value, onChange, theme, tr }: Props) {
  return (
    <select
      value={String(value ?? "")}
      onChange={(e) => onChange(e.target.value)}
      className="w-full max-w-md border-0 border-b-2 bg-transparent py-2 text-[24px] outline-none"
      style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
      aria-label={field.title}
    >
      <option value="" style={{ color: "#333" }}>Type or select an option</option>
      {(field.choices ?? []).map((c) => (
        <option key={c.id} value={c.id} style={{ color: "#333" }}>{tr(`${field.id}.choice.${c.id}`, c.label)}</option>
      ))}
    </select>
  );
}

export function RankingInput({ field, value, onChange, theme }: Props) {
  const ids = (field.choices ?? []).map((c) => c.id);
  const order: string[] = Array.isArray(value) && value.length === ids.length ? value : ids;
  const move = (i: number, d: number) => {
    const o = [...order];
    const j = i + d;
    if (j < 0 || j >= o.length) return;
    [o[i], o[j]] = [o[j], o[i]];
    onChange(o);
  };
  useEffect(() => {
    if (!Array.isArray(value)) onChange(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="flex max-w-md flex-col gap-2">
      {order.map((id, i) => (
        <div key={id} className="flex items-center gap-3 border px-3 py-2.5" style={{ borderColor: theme.answer, color: theme.answer, background: `${theme.answer}14`, borderRadius: 8 }}>
          <span className="flex h-6 w-6 items-center justify-center rounded text-[12px] font-semibold" style={{ background: theme.answer, color: theme.background }}>{i + 1}</span>
          <span className="flex-1 text-[18px]">{field.choices?.find((c) => c.id === id)?.label}</span>
          <button type="button" aria-label="Move up" onClick={() => move(i, -1)} className="px-1 opacity-70 hover:opacity-100">↑</button>
          <button type="button" aria-label="Move down" onClick={() => move(i, 1)} className="px-1 opacity-70 hover:opacity-100">↓</button>
        </div>
      ))}
    </div>
  );
}

export function LegalInput({ value, onChange, theme }: Props) {
  const on = !!value;
  return (
    <button
      type="button"
      onClick={() => onChange(on ? undefined : true)}
      className="flex max-w-md items-center gap-3 border px-3 py-2.5 text-left"
      style={{ borderColor: theme.answer, color: theme.answer, background: on ? `${theme.answer}40` : `${theme.answer}14`, borderRadius: 8 }}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded border" style={{ borderColor: theme.answer, background: on ? theme.answer : "transparent", color: theme.background }}>
        {on && <Check size={14} strokeWidth={3} />}
      </span>
      <span className="text-[18px]">I accept</span>
    </button>
  );
}

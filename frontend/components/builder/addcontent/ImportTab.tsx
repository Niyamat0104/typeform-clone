"use client";

import { useState } from "react";
import { Button, inputCls } from "@/components/ui/ui";

export interface ImportedQuestion { title: string; choices: string[] }

const MAX = 50;

/** "Question: a, b, c" becomes a multiple-choice question; a plain line becomes short text. */
export function parseQuestions(text: string): ImportedQuestion[] {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, MAX).map((line) => {
    const i = line.indexOf(":");
    if (i > 0 && i < line.length - 1) {
      const choices = line.slice(i + 1).split(",").map((c) => c.trim()).filter(Boolean).slice(0, 20);
      if (choices.length >= 2) return { title: line.slice(0, i).trim().slice(0, 300), choices };
    }
    return { title: line.slice(0, 300), choices: [] };
  });
}

export function ImportTab({ onImport }: { onImport: (qs: ImportedQuestion[]) => void }) {
  const [text, setText] = useState("");
  const qs = parseQuestions(text);
  return (
    <div className="mx-auto max-w-2xl">
      <h3 className="text-[16px] font-semibold">Import questions</h3>
      <p className="mt-1 text-[14px] text-ink/60">Paste one question per line. Add choices after a colon, separated by commas, to make a multiple-choice question.</p>
      <textarea aria-label="Questions to import" rows={9} className={`${inputCls} mt-4 font-mono text-[13px]`} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={"What's your name?\nWhat's your favourite colour: Red, Blue, Green\nAnything else you'd like to tell us?"} />
      <div className="mt-4 flex items-center justify-between">
        <span className="text-[13px] text-ink/50">{qs.length ? `${qs.length} question${qs.length === 1 ? "" : "s"} found${qs.length === MAX ? ` (limit ${MAX})` : ""}` : "Nothing to import yet"}</span>
        <Button disabled={!qs.length} onClick={() => { onImport(qs); setText(""); }}>Import {qs.length || ""} question{qs.length === 1 ? "" : "s"}</Button>
      </div>
    </div>
  );
}

"use client";

import { useEffect, type ButtonHTMLAttributes, type ReactNode } from "react";
import { X } from "lucide-react";
import clsx, { type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** clsx + tailwind-merge: later utility classes override earlier ones (e.g. `w-auto` over `w-full`). */
export const cn = (...a: ClassValue[]) => twMerge(clsx(a));

export function Button({
  variant = "primary",
  size = "md",
  className,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "dark";
  size?: "sm" | "md";
}) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        size === "sm" ? "px-3 py-1.5 text-[13px]" : "px-4 py-2.5 text-[14px]",
        variant === "primary" && "bg-plum-600 text-white hover:bg-plum-500",
        variant === "dark" && "bg-ink text-white hover:bg-black",
        variant === "secondary" && "border border-line bg-surface text-ink hover:bg-lilac",
        variant === "ghost" && "text-ink/70 hover:bg-lilac hover:text-ink",
        variant === "danger" && "bg-red-600 text-white hover:bg-red-500",
        className,
      )}
    />
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
  neutral,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: ReactNode;
  hint?: ReactNode;
  disabled?: boolean;
  /** Grey/ink switch instead of the brand purple (used in the builder side panel). */
  neutral?: boolean;
}) {
  return (
    <label className={cn("flex items-start justify-between gap-3", disabled ? "opacity-50" : "cursor-pointer")}>
      {(label || hint) && (
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] text-ink">{label}</span>
          {hint && <span className="mt-0.5 block text-[12px] text-ink/55">{hint}</span>}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-5 w-[38px] shrink-0 rounded-full transition",
          checked ? (neutral ? "bg-ink/70" : "bg-plum-600") : neutral ? "bg-ink/[0.08]" : "bg-ink/20",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full shadow transition-all", neutral && !checked ? "bg-ink/60" : "bg-surface",
            checked ? "left-[18px]" : "left-0.5",
          )}
        />
      </button>
    </label>
  );
}

export function Modal({
  open,
  onClose,
  title,
  header,
  children,
  width = "max-w-xl",
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  /** replaces the title (e.g. to show tabs) */
  header?: ReactNode;
  children: ReactNode;
  width?: string;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-black/45" onClick={onClose} />
      <div className={cn("relative flex max-h-[90vh] w-full flex-col rounded-2xl bg-surface shadow-2xl", width)}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          {header ?? <h2 className="text-[17px] font-semibold">{title}</h2>}
          <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-ink/50 hover:bg-lilac hover:text-ink">
            <X size={20} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-ink/50">{children}</span>;
}

export const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[14px] text-ink outline-none transition placeholder:text-ink/35 focus:border-plum-500 focus:ring-2 focus:ring-plum-500/20";

export function Chip({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "plum" | "amber" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-medium",
        tone === "gray" && "bg-ink/8 text-ink/70",
        tone === "green" && "bg-emerald-100 text-emerald-800",
        tone === "plum" && "bg-lilac text-plum-600",
        tone === "amber" && "bg-amber-100 text-amber-800",
      )}
    >
      {children}
    </span>
  );
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-surface px-6 py-16 text-center">
      {icon && <div className="mb-4 text-plum-500">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-2 max-w-md text-[14px] text-ink/60">{children}</div>
    </div>
  );
}

export function copyText(text: string) {
  return navigator.clipboard?.writeText(text).catch(() => {});
}

export function fileToDataUrl(file: File, maxMb = 1.5): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxMb * 1024 * 1024) return reject(new Error(`File is larger than ${maxMb}MB`));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

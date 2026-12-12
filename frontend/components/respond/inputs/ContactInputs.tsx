"use client";

import type { Props } from "./shared";

export function ContactInput({ field, value, onChange, theme }: Props) {
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const labels: Record<string, string> = { firstName: "First name", lastName: "Last name", email: "Email", phone: "Phone number", company: "Company" };
  const active = Object.entries(field.contactFields ?? {}).filter(([, on]) => on);
  return (
    <div className="grid max-w-2xl gap-5 md:grid-cols-2">
      {active.map(([k]) => (
        <label key={k} className="block">
          <span className="text-[14px] opacity-70" style={{ color: theme.answer }}>{labels[k]}</span>
          <input
            type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
            value={v[k] ?? ""}
            onChange={(e) => onChange({ ...v, [k]: e.target.value })}
            className="mt-1 w-full border-0 border-b-2 bg-transparent py-1.5 text-[22px] outline-none"
            style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
          />
        </label>
      ))}
    </div>
  );
}

export function AddressInput({ value, onChange, theme }: Props) {
  const v = (typeof value === "object" && value && !Array.isArray(value) ? value : {}) as Record<string, string>;
  const rows: [string, string, string][] = [
    ["line1", "Address", "md:col-span-2"], ["line2", "Address line 2 (optional)", "md:col-span-2"],
    ["city", "City", ""], ["state", "State / Region", ""], ["zip", "Postcode / ZIP", ""], ["country", "Country", ""],
  ];
  return (
    <div className="grid max-w-2xl gap-5 md:grid-cols-2">
      {rows.map(([k, label, span]) => (
        <label key={k} className={`block ${span}`}>
          <span className="text-[14px] opacity-70" style={{ color: theme.answer }}>{label}</span>
          <input
            value={v[k] ?? ""}
            maxLength={120}
            autoComplete={({ line1: "address-line1", line2: "address-line2", city: "address-level2", state: "address-level1", zip: "postal-code", country: "country-name" } as Record<string, string>)[k]}
            onChange={(e) => onChange({ ...v, [k]: e.target.value })}
            className="mt-1 w-full border-0 border-b-2 bg-transparent py-1.5 text-[22px] outline-none"
            style={{ color: theme.answer, borderColor: `${theme.answer}66` }}
          />
        </label>
      ))}
    </div>
  );
}

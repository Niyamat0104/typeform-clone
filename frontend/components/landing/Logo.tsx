export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
        <rect x="1" y="1" width="26" height="26" rx="8" fill="currentColor" />
        <path
          d="M9 11.5h10M9 16.5h6"
          stroke="#262026"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-[22px] font-semibold tracking-tight">Formora</span>
    </span>
  );
}

/** Two-panel page body: a left rail (lists, actions) and the main panel. */
export function RailLayout({ rail, children }: { rail: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4 md:flex-row">
      <aside className="shrink-0 rounded-2xl border border-line bg-white p-4 md:w-72">{rail}</aside>
      <section className="min-w-0 flex-1 rounded-2xl border border-line bg-white p-5 md:p-6">{children}</section>
    </div>
  );
}

export function RailHeading({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between px-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/45">{children}</p>
      {action}
    </div>
  );
}

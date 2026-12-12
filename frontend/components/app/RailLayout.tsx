/** Panel under the tab row: a left rail (lists, actions) and the main area, inside one rounded surface. */
export function RailLayout({ rail, children }: { rail: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-9.5rem)] w-full max-w-[1800px] flex-col rounded-b-2xl border-t border-line bg-paper md:flex-row">
      <aside className="flex shrink-0 flex-col border-line p-4 md:w-80 md:border-r">{rail}</aside>
      <section className="min-w-0 flex-1 p-5 md:p-7">{children}</section>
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

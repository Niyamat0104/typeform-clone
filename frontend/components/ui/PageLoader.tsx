/** Full-screen loading state: two rounded shapes trade places, like Typeform's logo loader. */
export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex min-h-screen w-full items-center justify-center bg-surface text-night dark:text-ink">
      <div className="relative h-[62px] w-[94px]">
        <span className="loader-a absolute left-0 top-0 h-[62px] w-16 rounded-[16px] bg-current" />
        <span className="loader-b absolute left-[68px] top-0 h-[62px] w-[26px] rounded-[13px] bg-current" />
      </div>
    </div>
  );
}

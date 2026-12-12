import { LayoutTemplate } from "lucide-react";
import { Empty } from "@/components/ui/ui";

export default function PagesPage() {
  return (
    <div className="mx-auto mt-4 max-w-[1800px] rounded-b-2xl border-t border-line bg-paper py-24">
      <Empty icon={<LayoutTemplate size={36} />} title="Pages are not available yet">
        Standalone landing pages are on the roadmap. Share your forms from the builder&apos;s Share tab in the meantime.
      </Empty>
    </div>
  );
}

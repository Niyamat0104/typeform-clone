import { FlaskConical } from "lucide-react";
import { Empty } from "@/components/ui/ui";

export default function ResearchPage() {
  return (
    <div className="mx-auto mt-4 max-w-[1800px] rounded-b-2xl border-t border-line bg-paper py-24">
      <Empty icon={<FlaskConical size={36} />} title="Research Flow is not available yet">
        Guided research studies are on the roadmap. Use Insights to analyse the responses you already collect.
      </Empty>
    </div>
  );
}

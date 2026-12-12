"use client";

import { useParams } from "next/navigation";
import { WorkflowView } from "@/components/builder/WorkflowView";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <WorkflowView id={id} />;
}

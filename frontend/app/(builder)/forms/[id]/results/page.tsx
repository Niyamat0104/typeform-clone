"use client";

import { useParams } from "next/navigation";
import { ResultsTab } from "@/components/builder/ResultsTab";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ResultsTab id={id} />;
}

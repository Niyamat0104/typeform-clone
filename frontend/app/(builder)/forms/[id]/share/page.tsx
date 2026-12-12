"use client";

import { useParams } from "next/navigation";
import { ShareTab } from "@/components/builder/ShareTab";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ShareTab id={id} />;
}

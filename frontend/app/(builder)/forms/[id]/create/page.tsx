"use client";

import { useParams } from "next/navigation";
import { CreateTab } from "@/components/builder/CreateTab";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <CreateTab id={id} />;
}

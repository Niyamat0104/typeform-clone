"use client";

import { useParams } from "next/navigation";
import { ConnectTab } from "@/components/builder/ConnectTab";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ConnectTab id={id} />;
}

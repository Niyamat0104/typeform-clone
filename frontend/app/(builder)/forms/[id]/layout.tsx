import { Suspense } from "react";
import { BuilderShell } from "@/components/builder/BuilderShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-paper" />}>
      <BuilderShell>{children}</BuilderShell>
    </Suspense>
  );
}

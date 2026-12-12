import { PageLoader } from "@/components/ui/PageLoader";
import { Suspense } from "react";
import { BuilderShell } from "@/components/builder/BuilderShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoader />}>
      <BuilderShell>{children}</BuilderShell>
    </Suspense>
  );
}

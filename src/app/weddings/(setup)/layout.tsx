import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/modules/auth/identity";
import { WeddingHeader } from "@/components/wedding/header";
async function Shell({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh bg-home-paper font-home-body text-home-ink">
      <WeddingHeader name={user.name} />
      {children}
    </div>
  );
}
export default function WeddingLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p>Loading your workspace…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

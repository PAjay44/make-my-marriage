import { Suspense } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/modules/auth/identity";
import { taskEvent } from "@/modules/events/service";
import { vendorBoard, VendorError } from "@/modules/vendor/service";
import { VendorScreen } from "@/components/vendor/vendor-screen";
import { TeamScreen } from "@/components/team/team-screen";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">Loading vendor services.</p>}>
      <Services params={params} />
    </Suspense>
  );
}
async function Services({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  const event = await taskEvent(id);
  if (!event) notFound();
  const board = await vendorBoard(user.id, event.weddingId, id).catch(
    (error: unknown) => {
      if (error instanceof VendorError) notFound();
      throw error;
    },
  );
  return (
    <TeamScreen user={user} weddingId={event.weddingId} active="vendors">
      <main className="min-h-dvh bg-home-surface">
        {board.access.admin && (
          <Link className="inline-block p-4 underline" href="/weddings">
            My workspaces
          </Link>
        )}
        <VendorScreen weddingId={event.weddingId} board={board} />
      </main>
    </TeamScreen>
  );
}

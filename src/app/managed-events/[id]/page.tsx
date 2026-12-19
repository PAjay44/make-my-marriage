import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { assignedEvent, taskEvent } from "@/modules/events/service";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6">Loading workspace.</p>}>
      <Workspace params={params} />
    </Suspense>
  );
}

async function Workspace({ params }: { params: Promise<{ id: string }> }) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  const [assigned, event] = await Promise.all([
    assignedEvent(user.id, id),
    taskEvent(id),
  ]);
  if (!assigned || !event) notFound();
  return redirect("/team-workspace/" + event.weddingId);
}

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { assignedEvent, taskEvent } from "@/modules/events/service";
import { teamOperators } from "@/modules/task/service";
import { ManagerTeamPage } from "@/components/team/manager-team-page";
import { TeamScreen } from "@/components/team/team-screen";

export const metadata = { title: "Ceremony Team | Make My Marriage" };
export default function Page(props: PageProps<"/managed-events/[id]/team">) {
  return (
    <Suspense fallback={<p className="p-6">Loading ceremony team.</p>}>
      <Team {...props} />
    </Suspense>
  );
}
async function Team({ params }: PageProps<"/managed-events/[id]/team">) {
  const user = await requireUser();
  const { id } = await params;
  if (!(await assignedEvent(user.id, id))) notFound();
  const event = await taskEvent(id);
  if (!event) notFound();
  const data = await teamOperators(user.id, { eventId: id });
  return (
    <TeamScreen user={user} weddingId={event.weddingId} active="team">
      <ManagerTeamPage eventId={id} data={data} />
    </TeamScreen>
  );
}

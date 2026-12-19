import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { taskBoard, TaskError } from "@/modules/task/service";
import { TaskScreen } from "@/components/tasks/task-screen";
import { taskEvent } from "@/modules/events/service";
import { TeamScreen } from "@/components/team/team-screen";
export default function Page(props: PageProps<"/managed-events/[id]/tasks">) {
  return (
    <Suspense fallback={<p className="p-6">Loading tasks…</p>}>
      <Board {...props} />
    </Suspense>
  );
}
async function Board({ params }: PageProps<"/managed-events/[id]/tasks">) {
  const user = await requireUser(),
    { id } = await params;
  const board = await taskBoard(user.id, { eventId: id }).catch((e) => {
    if (e instanceof TaskError) notFound();
    throw e;
  });
  const event = await taskEvent(id);
  if (!event) notFound();
  return (
    <TeamScreen user={user} weddingId={event.weddingId} active="tasks">
      <TaskScreen
        {...board}
        role="manager"
        eventsHref={"/managed-events/" + id}
        inTeamShell
      />
    </TeamScreen>
  );
}

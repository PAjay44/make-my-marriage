import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { taskBoard } from "@/modules/task/service";
import { TaskScreen } from "@/components/tasks/task-screen";
import Link from "next/link";
import { notFound } from "next/navigation";
import { teamWorkspaces } from "@/modules/workspace-access/service";
import { TeamScreen } from "@/components/team/team-screen";
type Props = { searchParams: Promise<{ wedding?: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading your tasks…</p>}>
      <Board {...props} />
    </Suspense>
  );
}
async function Board({ searchParams }: Props) {
  const user = await requireUser();
  const workspaces = await teamWorkspaces(user.id);
  const requested = (await searchParams).wedding;
  const id = requested ?? [...workspaces.keys()][0];
  if (requested && !workspaces.has(requested)) notFound();
  const access = id ? workspaces.get(id) : null;
  const board = await taskBoard(user.id, { operator: true });
  if (access) {
    const ids = new Set(access.eventIds);
    board.events = board.events.filter((event) => ids.has(event.id));
    board.tasks = board.tasks.filter((task) => ids.has(task.eventId));
    board.operators = board.operators.filter((operator) =>
      ids.has(operator.eventId),
    );
  }
  const screen = (
    <>
      {!id && (
        <Link href="/my-photos" className="inline-block p-4 underline">
          My Photo Albums
        </Link>
      )}
      <TaskScreen
        {...board}
        role="operator"
        eventsHref={id ? "/team-workspace/" + id : "/weddings"}
        inTeamShell={!!id}
      />
    </>
  );
  return id ? (
    <TeamScreen user={user} weddingId={id} active="tasks">
      {screen}
    </TeamScreen>
  ) : (
    screen
  );
}

import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { taskBoard, TaskError } from "@/modules/task/service";
import { TaskScreen } from "@/components/tasks/task-screen";
export const metadata = { title: "Tasks & Delegation | Make My Marriage" };
export default function Page(props: PageProps<"/weddings/[id]/tasks">) {
  return (
    <Suspense fallback={<p className="p-6">Loading tasks…</p>}>
      <Board {...props} />
    </Suspense>
  );
}
async function Board({
  params,
  searchParams,
}: PageProps<"/weddings/[id]/tasks">) {
  const user = await requireUser(),
    { id } = await params;
  const board = await taskBoard(user.id, { weddingId: id }).catch((e) => {
    if (e instanceof TaskError) notFound();
    throw e;
  });
  const selected = (await searchParams).event;
  return (
    <TaskScreen
      {...board}
      role="admin"
      initialEvent={typeof selected === "string" ? selected : undefined}
      eventsHref={"/weddings/" + id + "/events"}
    />
  );
}

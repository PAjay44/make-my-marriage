import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { taskBoard } from "@/modules/task/service";
import { TaskScreen } from "@/components/tasks/task-screen";
import Link from "next/link";
export default function Page() {
  return (
    <Suspense fallback={<p className="p-6">Loading your tasks…</p>}>
      <Board />
    </Suspense>
  );
}
async function Board() {
  const user = await requireUser();
  return (
    <>
      <Link href="/my-photos" className="inline-block p-4 underline">
        My Photo Albums
      </Link>
      <TaskScreen
        {...await taskBoard(user.id, { operator: true })}
        role="operator"
        eventsHref="/weddings"
      />
    </>
  );
}

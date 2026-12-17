import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { GuestBoardScreen } from "@/components/guest/guest-board";
import { guestEventDetails } from "@/modules/events/service";
import { GuestError, guestBoard } from "@/modules/guest/service";

export const metadata = { title: "Ceremony Guests | Make My Marriage" };

export default function Page(props: PageProps<"/event-guests/[id]">) {
  return (
    <Suspense fallback={<p className="p-6">Loading guests.</p>}>
      <Guests {...props} />
    </Suspense>
  );
}
async function Guests({ params }: PageProps<"/event-guests/[id]">) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const event = await guestEventDetails(id);
  if (!event) notFound();
  const board = await guestBoard(user.id, event.weddingId, event.id).catch(
    (error: unknown) => {
      if (error instanceof GuestError) notFound();
      throw error;
    },
  );
  if (board.role === "admin")
    redirect("/weddings/" + event.weddingId + "/guests");
  const back =
    board.role === "operator" ? "/my-tasks" : "/managed-events/" + id;
  return (
    <main className="min-h-dvh bg-home-surface font-home-body text-home-ink">
      <header className="border-b border-home-line bg-white px-6 py-4 text-sm text-home-primary">
        <Link href={back}>
          ←{" "}
          {board.role === "operator"
            ? "My Assigned Tasks"
            : "Back to workspace"}
        </Link>
      </header>
      <GuestBoardScreen
        weddingId={event.weddingId}
        scopeEvent={id}
        board={board}
      />
    </main>
  );
}

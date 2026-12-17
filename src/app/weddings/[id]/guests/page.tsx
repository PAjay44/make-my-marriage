import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { GuestBoardScreen } from "@/components/guest/guest-board";
import { GuestError, guestBoard } from "@/modules/guest/service";

export const metadata = { title: "Guests & Invitations | Make My Marriage" };

export default function Page(props: PageProps<"/weddings/[id]/guests">) {
  return (
    <Suspense fallback={<p className="p-6">Loading guests.</p>}>
      <Guests {...props} />
    </Suspense>
  );
}
async function Guests({ params }: PageProps<"/weddings/[id]/guests">) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const board = await guestBoard(user.id, id).catch((error: unknown) => {
    if (error instanceof GuestError) notFound();
    throw error;
  });
  return <GuestBoardScreen weddingId={id} board={board} />;
}

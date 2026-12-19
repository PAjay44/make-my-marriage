import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { taskEvent } from "@/modules/events/service";
import { albumDetail, GalleryError } from "@/modules/gallery/service";
import { AlbumScreen } from "@/components/gallery/album-screen";
import { TeamScreen } from "@/components/team/team-screen";
type Props = { params: Promise<{ id: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading album.</p>}>
      <Album {...props} />
    </Suspense>
  );
}
async function Album({ params }: Props) {
  const [user, { id }] = await Promise.all([requireUser(), params]);
  const event = await taskEvent(id);
  if (!event) notFound();
  const album = await albumDetail(user.id, event.weddingId, id).catch(
    (error: unknown) => {
      if (error instanceof GalleryError) notFound();
      throw error;
    },
  );
  return (
    <TeamScreen user={user} weddingId={event.weddingId} active="photos">
      <AlbumScreen
        weddingId={event.weddingId}
        album={album}
        backHref={"/team-workspace/" + event.weddingId + "?section=photos"}
      />
    </TeamScreen>
  );
}

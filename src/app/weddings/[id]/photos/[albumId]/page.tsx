import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { albumDetail, GalleryError } from "@/modules/gallery/service";
import { AlbumScreen } from "@/components/gallery/album-screen";

type Props = { params: Promise<{ id: string; albumId: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading album.</p>}>
      <Album {...props} />
    </Suspense>
  );
}
async function Album({ params }: Props) {
  const [{ id, albumId }, user] = await Promise.all([params, requireUser()]);
  const album = await albumDetail(user.id, id, albumId).catch(
    (error: unknown) => {
      if (error instanceof GalleryError) notFound();
      throw error;
    },
  );
  return <AlbumScreen weddingId={id} album={album} />;
}

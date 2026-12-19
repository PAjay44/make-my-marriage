import { notFound } from "next/navigation";
import { Suspense } from "react";
import { guestAlbumDetail, GalleryError } from "@/modules/gallery/service";
import { AlbumScreen } from "@/components/gallery/album-screen";

export const metadata = {
  title: "Guest Photo Album | Make My Marriage",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
type Props = { params: Promise<{ token: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading album.</p>}>
      <GuestAlbum {...props} />
    </Suspense>
  );
}
async function GuestAlbum({ params }: Props) {
  const { token } = await params;
  const album = await guestAlbumDetail(token).catch((error: unknown) => {
    if (error instanceof GalleryError) notFound();
    throw error;
  });
  return (
    <AlbumScreen
      weddingId={album.weddingId}
      album={{
        id: album.eventId,
        name: album.eventName,
        date: album.date,
        venue: album.venue,
        city: album.city,
        photos: album.photos,
      }}
      guestToken={token}
    />
  );
}

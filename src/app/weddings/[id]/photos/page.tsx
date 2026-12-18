import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { galleryBoard } from "@/modules/gallery/service";
import { GalleryScreen } from "@/components/gallery/gallery-screen";

export const metadata = { title: "Wedding Photos | Make My Marriage" };
type Props = { params: Promise<{ id: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading photo albums.</p>}>
      <Gallery {...props} />
    </Suspense>
  );
}
async function Gallery({ params }: Props) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const board = await galleryBoard(user.id, id);
  return <GalleryScreen weddingId={id} board={board} />;
}

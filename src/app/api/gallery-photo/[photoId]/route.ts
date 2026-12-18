import { signedInUser } from "@/modules/auth/identity";
import { photoObject, guestPhotoObject } from "@/modules/gallery/uploads";
import { GalleryError } from "@/modules/gallery/service";
import { signedObjectUrl, StorageError } from "@/integrations/storage/r2";
import { z } from "zod";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ photoId: string }> },
) {
  const { photoId } = await params;
  const query = new URL(request.url).searchParams;
  const weddingId = query.get("wedding") ?? "";
  const eventId = query.get("event") ?? "";
  if (
    !z.uuid().safeParse(photoId).success ||
    !z.uuid().safeParse(eventId).success ||
    !/^[a-f0-9]{64}$/.test(weddingId)
  )
    return new Response(null, { status: 404 });
  try {
    const guest = query.get("guest");
    let key: string | undefined;
    if (guest) {
      key = await guestPhotoObject(
        guest,
        photoId,
        query.get("size") === "thumb",
      );
    } else {
      const user = await signedInUser();
      if (!user) return new Response(null, { status: 401 });
      key = await photoObject(
        user.id,
        weddingId,
        eventId,
        photoId,
        query.get("size") === "thumb",
      );
    }
    if (!key) return new Response(null, { status: 404 });
    return new Response(null, {
      status: 302,
      headers: {
        Location: signedObjectUrl("GET", key),
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (error) {
    if (error instanceof GalleryError)
      return new Response(null, { status: 404 });
    if (error instanceof StorageError)
      return new Response(null, { status: 503 });
    throw error;
  }
}

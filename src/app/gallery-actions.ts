"use server";
import { z } from "zod";
import { signedInUser } from "@/modules/auth/identity";
import {
  createAlbum,
  reservePhoto,
  GalleryError,
} from "@/modules/gallery/service";
import { finishPhoto } from "@/modules/gallery/uploads";
import { signedObjectUrl, StorageError } from "@/integrations/storage/r2";

export async function saveAlbum(weddingId: string, data: FormData) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  const event = z.uuid().safeParse(data.get("eventId"));
  if (!event.success) return "Choose an event.";
  try {
    await createAlbum(user.id, weddingId, event.data);
    return "";
  } catch (error) {
    if (error instanceof GalleryError) return error.message;
    console.error(
      "Album creation failed",
      error instanceof Error ? error.name : "Unknown",
    );
    return "Unable to create the album. Please try again.";
  }
}
function message(error: unknown) {
  if (error instanceof GalleryError || error instanceof StorageError)
    return error.message;
  if (error instanceof z.ZodError)
    return error.issues[0]?.message ?? "Check the photo.";
  console.error(
    "Photo action failed",
    error instanceof Error ? error.name : "Unknown",
  );
  return "Unable to process this photo. Please try again.";
}
export async function beginPhoto(
  weddingId: string,
  eventId: string,
  file: { filename: string; contentType: string; size: number },
) {
  const user = await signedInUser();
  if (!user) return { error: "Sign in to continue." };
  try {
    // Check configuration before reserving a database record.
    signedObjectUrl("PUT", "configuration-check");
    const photo = await reservePhoto(user.id, weddingId, eventId, file);
    return {
      id: photo.id,
      url: signedObjectUrl("PUT", photo.temporaryKey, 900),
    };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function completePhoto(
  weddingId: string,
  eventId: string,
  photoId: string,
) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  if (!z.uuid().safeParse(photoId).success) return "Invalid photo.";
  try {
    await finishPhoto(user.id, weddingId, eventId, photoId);
    return "";
  } catch (error) {
    return message(error);
  }
}

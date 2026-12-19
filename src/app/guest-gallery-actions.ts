"use server";
import { z } from "zod";
import { reserveGuestPhoto, GalleryError } from "@/modules/gallery/service";
import { finishGuestPhoto } from "@/modules/gallery/uploads";
import { signedObjectUrl, StorageError } from "@/integrations/storage/r2";

function message(error: unknown) {
  if (error instanceof GalleryError || error instanceof StorageError)
    return error.message;
  if (error instanceof z.ZodError)
    return error.issues[0]?.message ?? "Check the photo.";
  return "Unable to process this photo. Please try again.";
}
export async function beginGuestPhoto(
  token: string,
  file: { filename: string; contentType: string; size: number },
) {
  try {
    signedObjectUrl("PUT", "configuration-check");
    const photo = await reserveGuestPhoto(token, file);
    return {
      id: photo.id,
      url: signedObjectUrl("PUT", photo.temporaryKey, 900),
    };
  } catch (error) {
    return { error: message(error) };
  }
}
export async function completeGuestPhoto(token: string, photoId: string) {
  if (!z.uuid().safeParse(photoId).success) return "Invalid photo.";
  try {
    await finishGuestPhoto(token, photoId);
    return "";
  } catch (error) {
    return message(error);
  }
}

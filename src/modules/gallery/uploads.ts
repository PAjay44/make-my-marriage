import sharp from "sharp";
import {
  deleteObject,
  readObject,
  writeObject,
} from "@/integrations/storage/r2";
import { albumAccess, guestAlbum, GalleryError } from "./service";
import { photos } from "./repository";

export async function finishPhoto(
  userId: string,
  weddingId: string,
  eventId: string,
  photoId: string,
) {
  await albumAccess(userId, weddingId, eventId);
  return finishForActor(userId, weddingId, eventId, photoId);
}

export async function finishGuestPhoto(token: string, photoId: string) {
  const scope = await guestAlbum(token);
  return finishForActor(scope.actor, scope.weddingId, scope.eventId, photoId);
}

async function finishForActor(
  userId: string,
  weddingId: string,
  eventId: string,
  photoId: string,
) {
  const filter = { _id: photoId, weddingId, eventId, uploader: userId };
  const photo = await photos().findOne(filter);
  if (!photo) throw new GalleryError("Photo not found.");
  if (photo.state === "ready") return;
  const claim = await photos().updateOne(
    { ...filter, state: "pending", expiresAt: { $gt: new Date() } },
    { $set: { state: "processing" } },
  );
  if (!claim.matchedCount)
    throw new GalleryError(
      "This upload expired or is already processing. Select the photo again.",
    );
  const originalKey =
    "photos/" + weddingId + "/" + eventId + "/" + photoId + "/original";
  const thumbnailKey =
    "photos/" + weddingId + "/" + eventId + "/" + photoId + "/thumbnail.webp";
  try {
    const bytes = await readObject(photo.temporaryKey, 25 * 1024 * 1024);
    if (bytes.length !== photo.size)
      throw new GalleryError("The uploaded file size does not match.");
    const image = sharp(bytes, {
      limitInputPixels: 40_000_000,
      failOn: "error",
    });
    const metadata = await image.metadata();
    const expected = {
      "image/jpeg": "jpeg",
      "image/png": "png",
      "image/webp": "webp",
    }[photo.contentType];
    if (!expected || metadata.format !== expected || (metadata.pages ?? 1) > 1)
      throw new GalleryError("Choose a single JPEG, PNG or WebP image.");
    // Re-encode to remove embedded metadata, including location information.
    const original = await image
      .clone()
      .rotate()
      .toFormat(expected as "jpeg" | "png" | "webp")
      .toBuffer();
    const thumbnail = await image
      .clone()
      .rotate()
      .resize(640, 480, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    await writeObject(originalKey, original, photo.contentType);
    await writeObject(thumbnailKey, thumbnail, "image/webp");
    await photos().updateOne(
      { ...filter, state: "processing" },
      { $set: { state: "ready", originalKey, thumbnailKey } },
    );
  } catch (error) {
    await photos().updateOne(
      { ...filter, state: "processing" },
      { $set: { state: "failed" } },
    );
    await Promise.allSettled([
      deleteObject(originalKey),
      deleteObject(thumbnailKey),
      deleteObject(photo.temporaryKey),
    ]);
    throw error;
  }
  await deleteObject(photo.temporaryKey).catch(() => {});
}

export async function guestPhotoObject(
  token: string,
  photoId: string,
  thumbnail: boolean,
) {
  const scope = await guestAlbum(token);
  const photo = await photos().findOne({
    _id: photoId,
    weddingId: scope.weddingId,
    eventId: scope.eventId,
    state: "ready",
  });
  return photo
    ? thumbnail
      ? photo.thumbnailKey
      : photo.originalKey
    : undefined;
}

export async function photoObject(
  userId: string,
  weddingId: string,
  eventId: string,
  photoId: string,
  thumbnail: boolean,
) {
  await albumAccess(userId, weddingId, eventId);
  const photo = await photos().findOne({
    _id: photoId,
    weddingId,
    eventId,
    state: "ready",
  });
  return photo
    ? thumbnail
      ? photo.thumbnailKey
      : photo.originalKey
    : undefined;
}

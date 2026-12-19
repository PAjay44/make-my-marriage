import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { database } from "@/lib/mongodb";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import {
  deleteObject,
  readObject,
  writeObject,
} from "@/integrations/storage/r2";
import { WebsiteError } from "./service";

const covers = () =>
  database().collection<{ _id: string; weddingId: string; key: string }>(
    "website_covers",
  );
export async function validCover(weddingId: string, id: string) {
  return (
    z.uuid().safeParse(id).success &&
    !!(await covers().findOne({ _id: id, weddingId }))
  );
}
export async function uploadCover(
  userId: string,
  weddingId: string,
  file: File,
) {
  if (!(await canOpenAdminWorkspace(userId, weddingId)))
    throw new WebsiteError("Admin access required.");
  if (
    file.size > 5 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw new WebsiteError("Choose a JPEG, PNG or WebP image up to 5 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  let image: Buffer;
  try {
    const source = sharp(bytes, {
      limitInputPixels: 40_000_000,
      failOn: "error",
    });
    const meta = await source.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format ?? "") ||
      (meta.pages ?? 1) > 1
    )
      throw new Error();
    image = await source
      .rotate()
      .resize({
        width: 1800,
        height: 1400,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new WebsiteError("The image could not be read.");
  }
  const id = randomUUID();
  const key = "website-covers/" + weddingId + "/" + id + ".webp";
  await writeObject(key, image, "image/webp");
  try {
    await covers().insertOne({ _id: id, weddingId, key });
  } catch (error) {
    await deleteObject(key).catch(() => {});
    throw error;
  }
  return id;
}
export async function coverBytes(weddingId: string, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const cover = await covers().findOne({ _id: id, weddingId });
  return cover ? readObject(cover.key, 5 * 1024 * 1024) : null;
}

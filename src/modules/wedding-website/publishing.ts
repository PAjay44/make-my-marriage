import { MongoServerError } from "mongodb";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { publicWebsiteEvents } from "@/modules/events/service";
import { websites } from "./repository";
import { slugSchema, type WebsiteContent } from "./schema";
import { WebsiteError } from "./service";

async function admin(userId: string, weddingId: string) {
  if (!(await canOpenAdminWorkspace(userId, weddingId)))
    throw new WebsiteError("Wedding Admin access is required.");
}
let indexReady: Promise<unknown> | undefined;
function slugIndex() {
  return (indexReady ??= websites()
    .createIndex(
      { slug: 1 },
      { unique: true, sparse: true, name: "unique_website_slug" },
    )
    .catch((error) => {
      indexReady = undefined;
      throw error;
    }));
}
export async function slugAvailable(
  userId: string,
  weddingId: string,
  input: unknown,
) {
  await admin(userId, weddingId);
  const parsed = slugSchema.safeParse(input);
  if (!parsed.success) throw new WebsiteError(parsed.error.issues[0].message);
  await slugIndex();
  return !(await websites().findOne(
    { slug: parsed.data, _id: { $ne: weddingId } },
    { projection: { _id: 1 } },
  ));
}
export async function publishWebsite(
  userId: string,
  weddingId: string,
  version: number,
  input: unknown,
) {
  await admin(userId, weddingId);
  const slug = slugSchema.safeParse(input);
  if (!slug.success) throw new WebsiteError(slug.error.issues[0].message);
  if (!Number.isSafeInteger(version) || version < 0)
    throw new WebsiteError("Invalid draft version.");
  await slugIndex();
  const site = await websites().findOne({ _id: weddingId, version });
  if (!site)
    throw new WebsiteError("This draft changed. Reload before publishing.");
  // Recheck visibility at publication time. Rendering also rechecks it on every request.
  const publicEvents = await publicWebsiteEvents(
    weddingId,
    site.draft.publicEventIds,
  );
  if (publicEvents.length !== site.draft.publicEventIds.length)
    throw new WebsiteError(
      "A selected event is no longer public. Review public events before publishing.",
    );
  try {
    const result = await websites().updateOne(
      { _id: weddingId, version },
      {
        $set: { slug: slug.data, published: site.draft, updatedAt: new Date() },
        $inc: { version: 1 },
      },
    );
    if (!result.matchedCount)
      throw new WebsiteError("This draft changed. Reload before publishing.");
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000)
      throw new WebsiteError("That website address is already taken.");
    throw error;
  }
  return slug.data;
}
export async function unpublishWebsite(
  userId: string,
  weddingId: string,
  version: number,
) {
  await admin(userId, weddingId);
  if (!Number.isSafeInteger(version) || version < 0)
    throw new WebsiteError("Invalid draft version.");
  const result = await websites().updateOne(
    { _id: weddingId, version },
    {
      $unset: { published: "" },
      $set: { updatedAt: new Date() },
      $inc: { version: 1 },
    },
  );
  if (!result.matchedCount)
    throw new WebsiteError("This website changed. Reload before trying again.");
}

export type PublicEvent = {
  id: string;
  name: string;
  date: string;
  start: string;
  venue: string;
  city: string;
  dress: string;
};
export async function websiteEvents(
  weddingId: string,
  content: WebsiteContent,
): Promise<PublicEvent[]> {
  return publicWebsiteEvents(weddingId, content.publicEventIds);
}
export async function publicWebsite(slug: string) {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success || parsed.data !== slug) return null;
  const site = await websites().findOne({
    slug: parsed.data,
    published: { $exists: true },
  });
  if (!site?.published) return null;
  return {
    weddingId: site._id,
    slug: parsed.data,
    content: site.published,
    events: await websiteEvents(site._id, site.published),
  };
}

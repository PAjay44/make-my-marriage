import { MongoServerError } from "mongodb";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { openWorkspace } from "@/modules/wedding/service";
import { listEvents, publicWebsiteEvents } from "@/modules/events/service";
import { websites } from "./repository";
import { draftSchema, templateSchema, type WebsiteContent } from "./schema";

export class WebsiteError extends Error {}

export async function workspaceWebsiteSummary(weddingId: string) {
  const website = await websites().findOne({ _id: weddingId });
  const content = website?.published ?? website?.draft;
  return website
    ? {
        headline: content!.headline,
        coupleName: content!.coupleName,
        weddingDate: content!.weddingDate,
        location: content!.location,
        story: content!.story,
        template: content!.template,
        venue: content!.venue,
        hasPublicCover: !!website.published?.coverId,
        published: !!website.published,
        slug: website.slug,
      }
    : null;
}

async function requireAdmin(userId: string, weddingId: string) {
  if (!(await canOpenAdminWorkspace(userId, weddingId)))
    throw new WebsiteError("Wedding Admin access is required.");
}

export async function websiteDashboard(userId: string, weddingId: string) {
  await requireAdmin(userId, weddingId);
  const [wedding, website, events] = await Promise.all([
    openWorkspace(userId, weddingId),
    websites().findOne({ _id: weddingId }),
    listEvents(userId, weddingId),
  ]);
  if (!wedding) throw new WebsiteError("Wedding not found.");
  return {
    coupleName: wedding.brideName + " & " + wedding.groomName,
    weddingDate: wedding.weddingDate,
    location: wedding.location,
    website: website
      ? {
          draft: {
            ...website.draft,
            publicEventIds: website.draft.publicEventIds.filter((id) =>
              events.some(
                (event) => event.id === id && event.visibility === "Public",
              ),
            ),
          },
          published: !!website.published,
          slug: website.slug,
          version: website.version,
          hasUnpublishedChanges:
            !!website.published &&
            JSON.stringify(website.draft) !== JSON.stringify(website.published),
        }
      : null,
    events: events.map((e) => ({
      id: e.id,
      name: e.name,
      visibility: e.visibility,
      date: e.date,
      start: e.start,
      venue: e.venue,
      city: e.city,
      dress: e.dress,
    })),
  };
}

export async function selectWebsiteTemplate(
  userId: string,
  weddingId: string,
  input: unknown,
) {
  await requireAdmin(userId, weddingId);
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) throw new WebsiteError("Choose a valid template.");
  const wedding = await openWorkspace(userId, weddingId);
  if (!wedding) throw new WebsiteError("Wedding not found.");
  const name = wedding.brideName + " & " + wedding.groomName;
  const publicEvents = await publicWebsiteEvents(weddingId);
  const draft: WebsiteContent = {
    template: parsed.data,
    coupleName: name,
    headline: name,
    weddingDate: wedding.weddingDate,
    location: wedding.location,
    story: wedding.description || "",
    venue: wedding.location,
    dressCode: "",
    welcomeMessage: "",
    publicEventIds: publicEvents.map((e) => e.id),
    timeZone: wedding.timeZone,
  };
  try {
    await websites().insertOne({
      _id: weddingId,
      draft,
      version: 0,
      updatedAt: new Date(),
    });
  } catch (error) {
    if (!(error instanceof MongoServerError && error.code === 11000))
      throw error;
    await websites().updateOne(
      { _id: weddingId },
      {
        $set: { "draft.template": parsed.data, updatedAt: new Date() },
        $inc: { version: 1 },
      },
    );
  }
}

export async function saveWebsiteDraft(
  userId: string,
  weddingId: string,
  version: number,
  input: unknown,
) {
  await requireAdmin(userId, weddingId);
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success || !Number.isSafeInteger(version) || version < 0)
    throw new WebsiteError("Check the website fields and try again.");
  if (parsed.data.coverId === undefined) delete parsed.data.coverId;
  if (parsed.data.timeZone === undefined) delete parsed.data.timeZone;
  if (parsed.data.storyTitle === undefined) delete parsed.data.storyTitle;
  const allowed = (
    await publicWebsiteEvents(weddingId, parsed.data.publicEventIds)
  ).length;
  if (
    allowed !== new Set(parsed.data.publicEventIds).size ||
    allowed !== parsed.data.publicEventIds.length
  )
    throw new WebsiteError(
      "Only public events from this wedding can be selected.",
    );
  if (parsed.data.coverId) {
    const { validCover } = await import("./covers");
    if (!(await validCover(weddingId, parsed.data.coverId)))
      throw new WebsiteError("This cover does not belong to this wedding.");
  }
  const result = await websites().updateOne(
    { _id: weddingId, version },
    {
      $set: { draft: parsed.data, updatedAt: new Date() },
      $inc: { version: 1 },
    },
  );
  if (!result.matchedCount)
    throw new WebsiteError("This draft changed. Reload before saving.");
}

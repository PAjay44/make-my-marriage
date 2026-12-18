import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  assignedEvents,
  guestEventDetails,
  listEvents,
  taskEvent,
} from "@/modules/events/service";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import {
  guestOperatorPermissions,
  photoOperatorEventIds,
} from "@/modules/task/service";
import { photoInvitation } from "@/modules/guest/invitation";
import { albums, photos } from "./repository";

export class GalleryError extends Error {}
const denied = () => new GalleryError("You do not have access to this album.");

export async function assignedAlbums(userId: string) {
  const [managed, operated] = await Promise.all([
    assignedEvents(userId),
    photoOperatorEventIds(userId),
  ]);
  const ids = [...new Set([...managed.map((event) => event._id), ...operated])];
  const result = [];
  for (const id of ids) {
    const event = await taskEvent(id);
    if (!event) continue;
    await albumAccess(userId, event.weddingId, id);
    if (await albums().findOne({ _id: id, weddingId: event.weddingId }))
      result.push({ id, name: event.name, weddingId: event.weddingId });
  }
  return result;
}

export async function albumAccess(
  userId: string,
  weddingId: string,
  eventId: string,
) {
  if (!z.uuid().safeParse(eventId).success) throw denied();
  const event = await taskEvent(eventId);
  if (!event || event.weddingId !== weddingId) throw denied();
  if (await canOpenAdminWorkspace(userId, weddingId)) return event;
  if (event.managerId === userId) return event;
  const permissions = await guestOperatorPermissions(userId, eventId);
  if (!permissions?.includes("photos")) throw denied();
  return event;
}

export async function createAlbum(
  userId: string,
  weddingId: string,
  eventId: string,
) {
  if (!(await canOpenAdminWorkspace(userId, weddingId))) throw denied();
  const event = await albumAccess(userId, weddingId, eventId);
  await albums().updateOne(
    { _id: eventId, weddingId },
    {
      $setOnInsert: {
        eventId,
        name: event.name,
        createdBy: userId,
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
}

export async function galleryBoard(userId: string, weddingId: string) {
  const events = await listEvents(userId, weddingId);
  const rows = await albums().find({ weddingId }).toArray();
  const counts = await photos()
    .aggregate<{ _id: string; count: number; coverId: string }>([
      { $match: { weddingId, state: "ready" } },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $group: {
          _id: "$albumId",
          count: { $sum: 1 },
          coverId: { $first: "$_id" },
        },
      },
    ])
    .toArray();
  return {
    events: events.map(({ id, name, date }) => ({ id, name, date })),
    albums: rows
      .filter((row) => events.some((event) => event.id === row.eventId))
      .map((row) => ({
        id: row._id,
        eventId: row.eventId,
        name:
          events.find((event) => event.id === row.eventId)?.name ?? row.name,
        date: events.find((event) => event.id === row.eventId)?.date ?? "",
        count: counts.find((count) => count._id === row._id)?.count ?? 0,
        coverId: counts.find((count) => count._id === row._id)?.coverId,
      })),
  };
}

export async function albumDetail(
  userId: string,
  weddingId: string,
  eventId: string,
) {
  const event = await albumAccess(userId, weddingId, eventId);
  const details = await guestEventDetails(eventId);
  const album = await albums().findOne({ _id: eventId, weddingId });
  if (!album) throw denied();
  const rows = await photos()
    .find({ weddingId, albumId: eventId, state: "ready" })
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();
  return {
    id: album._id,
    name: event.name,
    date: details?.date,
    venue: details?.venue,
    city: details?.city,
    photos: rows.map((p) => ({ id: p._id, filename: p.filename })),
  };
}

export async function reservePhoto(
  userId: string,
  weddingId: string,
  eventId: string,
  input: unknown,
) {
  await albumAccess(userId, weddingId, eventId);
  return reserveForAlbum(userId, weddingId, eventId, input);
}

export async function guestAlbum(token: string) {
  const scope = await photoInvitation(token);
  if (!scope) throw denied();
  const album = await albums().findOne({
    _id: scope.eventId,
    weddingId: scope.weddingId,
  });
  if (!album)
    throw new GalleryError("This event does not have a photo album yet.");
  return scope;
}

export async function guestAlbumDetail(token: string) {
  const scope = await guestAlbum(token);
  const rows = await photos()
    .find({
      weddingId: scope.weddingId,
      eventId: scope.eventId,
      state: "ready",
    })
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();
  return {
    ...scope,
    photos: rows.map((p) => ({ id: p._id, filename: p.filename })),
  };
}

export async function reserveGuestPhoto(token: string, input: unknown) {
  const scope = await guestAlbum(token);
  return reserveForAlbum(scope.actor, scope.weddingId, scope.eventId, input);
}

async function reserveForAlbum(
  userId: string,
  weddingId: string,
  eventId: string,
  input: unknown,
) {
  if (!(await albums().findOne({ _id: eventId, weddingId }))) throw denied();
  const file = z
    .object({
      filename: z.string().trim().min(1).max(200),
      contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      size: z
        .number()
        .int()
        .positive()
        .max(25 * 1024 * 1024),
    })
    .parse(input);
  const id = randomUUID();
  const temporaryKey = "pending/" + weddingId + "/" + eventId + "/" + id;
  const now = new Date();
  await photos().insertOne({
    _id: id,
    weddingId,
    albumId: eventId,
    eventId,
    uploader: userId,
    ...file,
    state: "pending",
    temporaryKey,
    createdAt: now,
    expiresAt: new Date(now.getTime() + 15 * 60_000),
  });
  return { id, temporaryKey };
}

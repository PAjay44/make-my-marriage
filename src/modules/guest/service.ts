import { randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { z } from "zod";
import { listEvents, guestEventDetails } from "@/modules/events/service";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import {
  eventGuestOperators,
  guestOperatorPermissions,
} from "@/modules/task/service";
import { emailError, nameError } from "@/modules/auth/validation";
import {
  guests,
  prepareGuests,
  rsvpSettings,
  type GuestCeremony,
} from "./repository";
import type { GuestBoard, GuestEvent } from "./schema";

export class GuestError extends Error {}
// The team workspace exposes names and RSVP state only, without contact details.
export async function workspaceGuestSummaries(weddingId: string) {
  return (await guests().find({ weddingId }).sort({ name: 1 }).toArray()).map(
    (guest) => ({
      id: guest._id,
      name: guest.name,
      ceremonies: guest.ceremonies.map(({ eventId, response, delivery }) => ({
        eventId,
        response,
        delivery,
      })),
    }),
  );
}
const unavailable = "You do not have permission for this ceremony.";

export async function guestScope(
  userId: string,
  weddingId: string,
  eventId?: string,
) {
  if (await canOpenAdminWorkspace(userId, weddingId)) {
    const events = eventId
      ? [await guestEventDetails(eventId)]
      : await listEvents(userId, weddingId);
    return {
      role: "admin" as const,
      canAdd: true,
      canSend: true,
      canReadResponses: true,
      events: events.flatMap((event) =>
        event && (!("weddingId" in event) || event.weddingId === weddingId)
          ? [event]
          : [],
      ),
    };
  }
  const event = eventId ? await guestEventDetails(eventId) : null;
  if (!event || event.weddingId !== weddingId)
    throw new GuestError(unavailable);
  if (event.managerId === userId)
    return {
      role: "manager" as const,
      canAdd: true,
      canSend: true,
      canReadResponses: true,
      events: [event],
    };
  const rights = await guestOperatorPermissions(userId, event.id);
  if (!rights) throw new GuestError(unavailable);
  return {
    role: "operator" as const,
    canAdd: rights.includes("guests"),
    canSend: rights.includes("invites"),
    canReadResponses: rights.includes("rsvps"),
    events: [event],
  };
}

export async function guestBoard(
  userId: string,
  weddingId: string,
  eventId?: string,
): Promise<GuestBoard> {
  const scope = await guestScope(userId, weddingId, eventId);
  const ids = scope.events.map((e) => e.id);
  const manageable = scope.role !== "operator";
  const [rows, settings, operatorList] = await Promise.all([
    scope.canAdd || scope.canSend || scope.canReadResponses
      ? guests()
          .find({
            ...weddingIdFilter(weddingId),
            ...(eventId ? { "ceremonies.eventId": eventId } : {}),
          })
          .sort({ name: 1 })
          .toArray()
      : [],
    rsvpSettings()
      .find({ _id: { $in: ids } })
      .toArray(),
    manageable
      ? Promise.all(
          ids.map(async (id) => [id, await eventGuestOperators(id)] as const),
        )
      : [],
  ]);
  const events: GuestEvent[] = scope.events.map(
    ({ id, name, date, start, venue, city }) => ({
      id,
      name,
      date,
      start,
      venue,
      city,
      deadline: settings.find((s) => s._id === id)?.deadline,
    }),
  );
  return {
    ...scope,
    events,
    operators: Object.fromEntries(operatorList),
    guests: rows.map((row) => ({
      id: row._id,
      name: row.name,
      email: row.email,
      phone: scope.canAdd ? row.phone : "",
      ceremonies: row.ceremonies
        .filter((c) => ids.includes(c.eventId))
        .map((c) => ({
          eventId: c.eventId,
          delivery:
            c.delivery === "Sending" &&
            c.attemptAt &&
            Date.now() - c.attemptAt.getTime() > 120000
              ? "Failed"
              : c.delivery,
          invited: !!c.sentAt,
          sentAt: c.sentAt?.toISOString(),
          response: scope.canReadResponses ? c.response : undefined,
          note: scope.canReadResponses ? c.note : undefined,
        })),
    })),
  };
}
const weddingIdFilter = (weddingId: string) => ({ weddingId });
const enrollment = (eventId: string): GuestCeremony => ({
  eventId,
  key: randomUUID(),
  delivery: "Not Sent",
});
export async function changeGuest(
  userId: string,
  weddingId: string,
  scopeEvent: string | undefined,
  data: FormData,
) {
  const scope = await guestScope(userId, weddingId, scopeEvent);
  const action = data.get("operation"),
    id = z.uuid().parse(data.get("id"));
  if (!scope.canAdd || (action !== "save" && scope.role !== "admin"))
    throw new GuestError(unavailable);
  await prepareGuests();
  const current = await guests().findOne({ _id: id, weddingId });
  if (action === "remove") {
    if (
      !current ||
      !(
        await guests().deleteOne({
          _id: id,
          weddingId,
          version: current.version,
        })
      ).deletedCount
    )
      throw new GuestError("The guest changed. Refresh and try again.");
    return;
  }
  if (action !== "save" && action !== "ceremonies")
    throw new GuestError("Unknown guest action.");
  if (action === "ceremonies" && !current)
    throw new GuestError("Guest unavailable.");
  const ids = scopeEvent
    ? [scopeEvent]
    : [...new Set(data.getAll("event").map(String))];
  if (ids.some((eventId) => !scope.events.some((e) => e.id === eventId)))
    throw new GuestError(unavailable);
  const name = String(data.get("name") ?? "").trim();
  const email = String(data.get("email") ?? "")
    .trim()
    .toLowerCase();
  const phone = z
    .string()
    .trim()
    .max(40, "Use up to 40 characters for the phone number.")
    .parse(String(data.get("phone") ?? ""));
  if (action === "save") {
    const error = nameError(name) || emailError(email);
    if (error) throw new GuestError(error);
  }
  const editId = z.uuid().parse(data.get("request"));
  if (
    current?.lastEditId === editId &&
    (!scopeEvent || current.ceremonies.some((c) => c.eventId === scopeEvent))
  )
    return;
  try {
    if (scopeEvent) {
      if (current && current.lastEditId !== editId)
        throw new GuestError("This email is already in your directory.");
      await guests().updateOne(
        { weddingId, email },
        {
          $setOnInsert: {
            _id: id,
            weddingId,
            email,
            name,
            phone,
            version: 0,
            lastEditId: editId,
            ceremonies: [],
          },
        },
        { upsert: true },
      );
      const row = await guests().findOne(
        { weddingId, email },
        { projection: { _id: 1 } },
      );
      if (!row) throw new GuestError("Guest unavailable.");
      const added = await guests().updateOne(
        { _id: row._id, weddingId, "ceremonies.eventId": { $ne: scopeEvent } },
        { $push: { ceremonies: enrollment(scopeEvent) }, $inc: { version: 1 } },
      );
      if (!added.modifiedCount)
        throw new GuestError(
          "This guest is already assigned to this ceremony.",
        );
      return;
    }
    const newCeremonies = ids.map((eventId) => {
      const existing = current?.ceremonies.find((c) => c.eventId === eventId);
      return existing && (action === "ceremonies" || email === current?.email)
        ? existing
        : enrollment(eventId);
    });
    if (current) {
      const result = await guests().updateOne(
        { _id: id, weddingId, version: current.version },
        {
          $set: {
            ...(action === "save" ? { name, email, phone } : {}),
            ceremonies: newCeremonies,
            lastEditId: editId,
          },
          $inc: { version: 1 },
        },
      );
      if (!result.matchedCount)
        throw new GuestError("The guest changed. Refresh and try again.");
    } else {
      await guests().insertOne({
        _id: id,
        weddingId,
        name,
        email,
        phone,
        ceremonies: newCeremonies,
        version: 0,
        lastEditId: editId,
      });
    }
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000)
      throw new GuestError(
        "This email is already in your directory. Edit their record instead.",
      );
    throw error;
  }
}

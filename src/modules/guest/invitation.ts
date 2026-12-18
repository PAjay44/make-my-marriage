import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { sendAccountEmail } from "@/integrations/account-email";
import { guestEventDetails } from "@/modules/events/service";
import { findWedding } from "@/modules/wedding/repository";
import { guests, rsvpSettings } from "./repository";
import { responses, type GuestEvent } from "./schema";
import { invitationEmail } from "./email";
import { GuestError, guestScope } from "./service";

const cooldown = 60_000;
const staleAttempt = 120_000;
const batchSize = 50;

function tokenFor(key: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Configure BETTER_AUTH_SECRET.");
  const signature = createHmac("sha256", secret)
    .update("guest-rsvp:" + key)
    .digest("hex");
  return key + "." + signature;
}

function isClosed(event: GuestEvent, timeZone: string) {
  const local = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  return (
    local >= event.date + " " + event.start ||
    (!!event.deadline && local.slice(0, 10) > event.deadline)
  );
}

export async function setDeadline(
  userId: string,
  weddingId: string,
  eventId: string,
  data: FormData,
) {
  const scope = await guestScope(userId, weddingId, eventId);
  const event = scope.events[0];
  if (!event || scope.role === "operator")
    throw new GuestError("You cannot change this RSVP deadline.");
  const deadline = z
    .union([z.literal(""), z.iso.date("Choose a valid RSVP deadline.")])
    .parse(data.get("deadline"));
  if (deadline > event.date)
    throw new GuestError("Choose a deadline on or before the ceremony date.");
  if (deadline)
    await rsvpSettings().updateOne(
      { _id: eventId },
      { $set: { deadline } },
      { upsert: true },
    );
  else await rsvpSettings().deleteOne({ _id: eventId });
}

export async function sendInvitations(
  userId: string,
  weddingId: string,
  eventId: string,
  data: FormData,
) {
  const scope = await guestScope(userId, weddingId, eventId);
  const event = scope.events[0];
  if (!scope.canSend || !event)
    throw new GuestError(
      "You do not have permission to send invitations for this ceremony.",
    );
  const mode = z
    .enum(["selected", "pending", "resend", "reminder"])
    .parse(data.get("mode"));
  if (mode === "reminder" && !scope.canReadResponses)
    throw new GuestError(
      "RSVP viewing permission is required to send reminders.",
    );
  const ids = [
    ...new Set(
      z
        .array(z.uuid())
        .max(batchSize, "Select up to 50 guests at a time.")
        .parse(data.getAll("guest")),
    ),
  ];
  if (mode !== "pending" && !ids.length)
    throw new GuestError("Select at least one guest.");
  const [wedding, settings] = await Promise.all([
    findWedding(weddingId),
    rsvpSettings().findOne({ _id: eventId }),
  ]);
  if (
    !wedding ||
    isClosed({ ...event, deadline: settings?.deadline }, wedding.timeZone)
  )
    throw new GuestError("RSVPs are closed for this ceremony.");
  const now = new Date();
  const eligible =
    mode === "resend" || mode === "reminder"
      ? {
          eventId,
          delivery: "Sent" as const,
          attemptAt: { $lte: new Date(+now - cooldown) },
          ...(mode === "reminder" ? { response: { $exists: false } } : {}),
        }
      : {
          eventId,
          $or: [
            { delivery: { $in: ["Not Sent", "Failed"] } },
            {
              delivery: "Sending",
              attemptAt: { $lte: new Date(+now - staleAttempt) },
            },
          ],
        };
  const rows = await guests()
    .find({
      weddingId,
      ...(ids.length ? { _id: { $in: ids } } : {}),
      ceremonies: { $elemMatch: eligible },
    })
    .sort({ name: 1, _id: 1 })
    .limit(batchSize + 1)
    .toArray();
  if (!rows.length)
    throw new GuestError(
      "No eligible guests. Wait a minute before resending an invitation.",
    );
  const base = new URL(z.url().parse(process.env.BETTER_AUTH_URL));
  let sent = 0,
    failed = 0,
    skipped = ids.length ? ids.length - rows.length : 0;
  for (const row of rows.slice(0, batchSize)) {
    const ceremony = row.ceremonies.find((item) => item.eventId === eventId)!;
    const attempt = randomUUID();
    const link = new URL("/rsvp/" + tokenFor(ceremony.key), base).href;
    const claimed = await guests().updateOne(
      {
        _id: row._id,
        weddingId,
        email: row.email,
        ceremonies: { $elemMatch: { ...eligible, key: ceremony.key } },
      },
      {
        $set: {
          "ceremonies.$.delivery": "Sending",
          "ceremonies.$.attempt": attempt,
          "ceremonies.$.attemptAt": new Date(),
        },
        $inc: { version: 1 },
      },
    );
    if (!claimed.modifiedCount) {
      skipped++;
      continue;
    }
    let delivered = false;
    try {
      const { subject, text, html } = invitationEmail(
        row.name,
        wedding.brideName + " & " + wedding.groomName,
        { ...event, deadline: settings?.deadline },
        link,
        mode === "reminder",
      );
      await sendAccountEmail(row.email, subject, text, html);
      delivered = true;
      sent++;
    } catch {
      failed++;
    }
    await guests().updateOne(
      {
        _id: row._id,
        weddingId,
        ceremonies: { $elemMatch: { eventId, attempt } },
      },
      {
        $set: {
          "ceremonies.$.delivery": delivered ? "Sent" : "Failed",
          ...(delivered ? { "ceremonies.$.sentAt": new Date() } : {}),
        },
        $inc: { version: 1 },
      },
    );
  }
  return { sent, failed, skipped, more: rows.length > batchSize };
}

async function loadInvitation(token: string) {
  if (!/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token)) return null;
  const [key] = token.split(".");
  if (!timingSafeEqual(Buffer.from(token), Buffer.from(tokenFor(key))))
    return null;
  const guest = await guests().findOne({ "ceremonies.key": key });
  const ceremony = guest?.ceremonies.find((entry) => entry.key === key);
  if (
    !guest ||
    !ceremony ||
    !(ceremony.sentAt || ceremony.delivery === "Sending")
  )
    return null;
  const [event, wedding, settings] = await Promise.all([
    guestEventDetails(ceremony.eventId),
    findWedding(guest.weddingId),
    rsvpSettings().findOne({ _id: ceremony.eventId }),
  ]);
  if (!event || !wedding || event.weddingId !== guest.weddingId) return null;
  const { brideName, groomName, weddingDate } = wedding;
  const { name, date, start, venue, city } = event;
  const details = {
    id: event.id,
    name,
    date,
    start,
    venue,
    city,
    deadline: settings?.deadline,
  };
  return {
    guest,
    key,
    view: {
      brideName,
      groomName,
      weddingDate,
      guestName: guest.name,
      event: details,
      choice: ceremony.response,
      note: ceremony.note ?? "",
      closed: isClosed(details, wedding.timeZone),
    },
  };
}

export async function publicInvitation(token: string) {
  return (await loadInvitation(token))?.view ?? null;
}

// The invitation capability is validated here before sharing its event scope.
export async function photoInvitation(token: string) {
  const invitation = await loadInvitation(token);
  if (!invitation) return null;
  return {
    weddingId: invitation.guest.weddingId,
    eventId: invitation.view.event.id,
    eventName: invitation.view.event.name,
    date: invitation.view.event.date,
    venue: invitation.view.event.venue,
    city: invitation.view.event.city,
    actor: "guest:" + invitation.guest._id,
  };
}

export async function recordRsvp(token: string, data: FormData) {
  const choice = z.enum(responses).parse(data.get("choice"));
  const note = z
    .string()
    .trim()
    .max(500, "Use up to 500 characters for dietary notes.")
    .parse(data.get("note"));
  const invitation = await loadInvitation(token);
  if (!invitation || invitation.view.closed)
    throw new GuestError("This invitation no longer accepts responses.");
  const { guest, key } = invitation;
  const result = await guests().updateOne(
    { _id: guest._id, weddingId: guest.weddingId, "ceremonies.key": key },
    {
      $set: { "ceremonies.$.response": choice, "ceremonies.$.note": note },
      $inc: { version: 1 },
    },
  );
  if (!result.modifiedCount)
    throw new GuestError("This invitation is no longer available.");
}

import { createHash, randomBytes } from "node:crypto";
import { MongoServerError } from "mongodb";
import { z } from "zod";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { emailError, nameError } from "@/modules/auth/validation";
import { sendAccountEmail } from "@/integrations/account-email";
import {
  formatInvitationDate,
  renderInvitation,
} from "@/integrations/invitation-template";
import { openWorkspace } from "@/modules/wedding/service";
import { ceremonies, type Ceremony } from "./repository";
import { eventSchema, managerTokenPattern, type EventView } from "./schema";
type Identity = { id: string; email: string; name: string };
export class EventError extends Error {}
const stale =
  "This event has changed. Close this dialog and reopen it to use the latest details.";
async function admin(userId: string, weddingId: string) {
  if (
    typeof weddingId !== "string" ||
    !(await canOpenAdminWorkspace(userId, weddingId))
  )
    throw new EventError("Wedding Admin access is required.");
}
function view(row: Ceremony): EventView {
  const { _id, version, manager, invitation } = row;
  return {
    ...eventSchema.parse(row),
    id: _id,
    version,
    manager: manager?.name ?? "",
    pending:
      invitation && invitation.expires > new Date() ? invitation.email : "",
  };
}
export async function listEvents(userId: string, weddingId: string) {
  await admin(userId, weddingId);
  return (
    await ceremonies()
      .find({ weddingId })
      .sort({ date: 1, start: 1, _id: 1 })
      .toArray()
  ).map(view);
}
export async function teamEventManagers(userId: string, weddingId: string) {
  await admin(userId, weddingId);
  const rows = await ceremonies()
    .find({ weddingId })
    .sort({ date: 1, start: 1 })
    .toArray();
  return rows.map((row) => ({
    id: row._id,
    name: row.name,
    version: row.version,
    manager: row.manager
      ? { name: row.manager.name, email: row.manager.email }
      : null,
    pending: row.invitation
      ? {
          email: row.invitation.email,
          expired: row.invitation.expires.getTime() <= Date.now(),
        }
      : null,
  }));
}

// Public website consumers receive only the fields explicitly approved for display.
export async function publicWebsiteEvents(weddingId: string, ids?: string[]) {
  const rows = await ceremonies()
    .find(
      {
        weddingId,
        visibility: "Public",
        ...(ids ? { _id: { $in: ids } } : {}),
      },
      {
        projection: { name: 1, date: 1, start: 1, venue: 1, city: 1, dress: 1 },
      },
    )
    .sort({ date: 1, start: 1, _id: 1 })
    .toArray();
  return rows.map((e) => ({
    id: e._id,
    name: e.name,
    date: e.date,
    start: e.start,
    venue: e.venue,
    city: e.city,
    dress: e.dress,
  }));
}
export async function updateEvent(
  user: Identity,
  weddingId: string,
  id: string,
  version: number,
  action: string,
  data: FormData,
) {
  await admin(user.id, weddingId);
  if (
    !z.uuid().safeParse(id).success ||
    !Number.isSafeInteger(version) ||
    version < 0
  )
    throw new EventError("Invalid event reference.");
  const filter = { _id: id, weddingId, version };
  if (action === "create" || action === "edit") {
    const parsed = eventSchema.safeParse(Object.fromEntries(data));
    if (!parsed.success) throw new EventError(parsed.error.issues[0].message);
    if (action === "create") {
      try {
        await ceremonies().insertOne({
          ...parsed.data,
          _id: id,
          weddingId,
          createdBy: user.id,
          version: 0,
        });
      } catch (e) {
        if (!(e instanceof MongoServerError && e.code === 11000)) throw e;
        const existing = await ceremonies().findOne({
          _id: id,
          weddingId,
          createdBy: user.id,
          version: 0,
          ...parsed.data,
        });
        if (!existing) throw new EventError(stale);
      }
      return;
    }
    if (
      !(
        await ceremonies().updateOne(filter, {
          $set: parsed.data,
          $inc: { version: 1 },
        })
      ).matchedCount
    )
      throw new EventError(stale);
    return;
  }
  if (action === "delete") {
    if (!(await ceremonies().deleteOne(filter)).deletedCount)
      throw new EventError(stale);
    return;
  }
  if (action === "remove-manager") {
    if (
      !(
        await ceremonies().updateOne(filter, {
          $unset: { manager: "", invitation: "" },
          $inc: { version: 1 },
        })
      ).matchedCount
    )
      throw new EventError(stale);
    return;
  }
  if (action === "cancel-manager-invite") {
    if (
      !(
        await ceremonies().updateOne(
          { ...filter, invitation: { $exists: true } },
          { $unset: { invitation: "" }, $inc: { version: 1 } },
        )
      ).matchedCount
    )
      throw new EventError(stale);
    return;
  }
  if (action !== "invite-manager")
    throw new EventError("Unknown event action.");
  const email = String(data.get("email") ?? "")
    .trim()
    .toLowerCase();
  const name = String(data.get("managerName") ?? "").trim();
  const invalid = emailError(email) || (name && nameError(name));
  if (invalid) throw new EventError(invalid);
  if (email === user.email.toLowerCase())
    throw new EventError("Enter the manager’s email address.");
  const token = id + "." + randomBytes(32).toString("hex");
  const url = new URL("/event-invite/" + token, process.env.BETTER_AUTH_URL);
  const digest = hash(token);
  const invitation = {
    email,
    name,
    digest,
    expires: new Date(Date.now() + 7 * 86400000),
  };
  const event = await ceremonies().findOneAndUpdate(filter, {
    $set: { invitation },
    $inc: { version: 1 },
  });
  if (!event) throw new EventError(stale);
  try {
    const wedding = await openWorkspace(user.id, weddingId);
    const message = renderInvitation({
      subject: "Manage " + event.name,
      heading: "You've been invited to manage an event.",
      name: name || undefined,
      intro:
        user.name +
        " has invited you to be the event manager for " +
        event.name +
        ".",
      details: [
        ...(wedding
          ? [wedding.brideName + " & " + wedding.groomName + "'s Wedding"]
          : []),
        event.name,
        formatInvitationDate(event.date),
        "Event Manager",
      ],
      description:
        "You'll be able to coordinate tasks, manage event guests and track event preparations.",
      action: "Accept Manager Invitation",
      url: url.href,
      note: "Sign in with " + email + " to accept within seven days.",
    });
    await sendAccountEmail(email, message.subject, message.text, message.html);
  } catch {
    await ceremonies().updateOne(
      { _id: id, weddingId, "invitation.digest": digest },
      { $unset: { invitation: "" }, $inc: { version: 1 } },
    );
    throw new EventError(
      "The email could not be sent. Reopen the event and try again.",
    );
  }
}
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
function inviteFilter(token: string) {
  if (!managerTokenPattern.test(token))
    throw new EventError("Invitation unavailable.");
  return {
    _id: token.split(".")[0],
    "invitation.digest": hash(token),
    "invitation.expires": { $gt: new Date() },
  };
}
export async function managerInvitation(token: string) {
  if (!managerTokenPattern.test(token)) return null;
  const row = await ceremonies().findOne(inviteFilter(token));
  return row?.invitation
    ? { name: row.name, email: row.invitation.email }
    : null;
}
export async function joinEvent(user: Identity, token: string) {
  const row = await ceremonies().findOneAndUpdate(
    { ...inviteFilter(token), "invitation.email": user.email.toLowerCase() },
    {
      $set: {
        manager: { userId: user.id, name: user.name, email: user.email },
      },
      $unset: { invitation: "" },
      $inc: { version: 1 },
    },
  );
  if (!row)
    throw new EventError("This invitation is unavailable for your account.");
  return row._id;
}
export async function assignedEvents(userId: string) {
  return ceremonies()
    .find({ "manager.userId": userId }, { projection: { _id: 1, name: 1 } })
    .sort({ date: 1, start: 1 })
    .toArray();
}

// Used by the authenticated wedding workspace after membership is verified.
export async function workspaceEventSummaries(weddingId: string) {
  return (
    await ceremonies().find({ weddingId }).sort({ date: 1, start: 1 }).toArray()
  ).map((event) => ({
    id: event._id,
    name: event.name,
    date: event.date,
    start: event.start,
    end: event.end,
    venue: event.venue,
    city: event.city,
    status: event.status,
    dress: event.dress,
    notes: event.notes,
    managerId: event.manager?.userId,
  }));
}
export async function assignedEvent(userId: string, id: string) {
  const row = await ceremonies().findOne({ _id: id, "manager.userId": userId });
  return row ? view(row) : null;
}
export async function taskEvent(id: string) {
  const row = await ceremonies().findOne(
    { _id: id },
    { projection: { name: 1, weddingId: 1, "manager.userId": 1 } },
  );
  return row
    ? {
        id,
        name: row.name,
        weddingId: row.weddingId,
        managerId: row.manager?.userId,
      }
    : null;
}
export async function guestEventDetails(id: string) {
  const row = await ceremonies().findOne({ _id: id });
  if (!row) return null;
  const { name, date, start, venue, city, weddingId, manager } = row;
  return {
    id,
    name,
    date,
    start,
    venue,
    city,
    weddingId,
    managerId: manager?.userId,
  };
}

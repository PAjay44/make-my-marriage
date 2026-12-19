import { createHash, randomBytes } from "node:crypto";
import { MongoServerError } from "mongodb";
import { z } from "zod";
import { listEvents, assignedEvent, taskEvent } from "@/modules/events/service";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { emailError } from "@/modules/auth/validation";
import { sendAccountEmail } from "@/integrations/account-email";
import { renderInvitation } from "@/integrations/invitation-template";
import { mongoClient } from "@/lib/mongodb";
import {
  tasks,
  operators,
  type OperatorRecord,
  type TaskRecord,
} from "./repository";
import {
  taskSchema,
  taskStatuses,
  permissionSchema,
  operatorTokenPattern,
  type OperatorView,
} from "./schema";

type Identity = { id: string; name: string; email: string };
export class TaskError extends Error {}
const changed = "This record changed. Reopen it and try again.";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const operatorView = ({
  _id,
  eventId,
  email,
  name,
  userId,
  permissions,
}: OperatorRecord): OperatorView => ({
  id: _id,
  eventId,
  email,
  name,
  active: !!userId,
  permissions,
});
function taskView(row: TaskRecord) {
  const {
    _id,
    eventId,
    title,
    description,
    due,
    priority,
    operator,
    status,
    version,
  } = row;
  return {
    id: _id,
    eventId,
    title,
    description,
    due,
    priority,
    operator,
    status,
    version,
  };
}
async function manager(userId: string, eventId: string) {
  const event = await taskEvent(eventId);
  if (
    !event ||
    (event.managerId !== userId &&
      !(await canOpenAdminWorkspace(userId, event.weddingId)))
  )
    throw new TaskError("You do not manage this event.");
  return event;
}
export async function taskBoard(
  userId: string,
  scope: { weddingId: string } | { eventId: string } | { operator: true },
) {
  if ("operator" in scope) {
    const memberships = await operators().find({ userId }).toArray();
    const valid = (
      await Promise.all(
        memberships.map(async (membership) => ({
          membership,
          event: await taskEvent(membership.eventId),
        })),
      )
    ).filter((item) => item.event !== null);
    const byId = new Map(
      valid.map(({ membership }) => [membership._id, membership.eventId]),
    );
    const rows = await tasks()
      .find({ operator: { $in: [...byId.keys()] } })
      .sort({ due: 1, _id: 1 })
      .toArray();
    return {
      events: valid.flatMap(({ event }) =>
        event ? [{ id: event.id, name: event.name }] : [],
      ),
      operators: valid.map(({ membership }) => operatorView(membership)),
      tasks: rows
        .filter((row) => byId.get(row.operator) === row.eventId)
        .map(taskView),
    };
  }
  const assigned =
    "eventId" in scope ? await assignedEvent(userId, scope.eventId) : null;
  if ("eventId" in scope && !assigned)
    throw new TaskError("You do not manage this event.");
  const events = (
    "weddingId" in scope
      ? await listEvents(userId, scope.weddingId)
      : assigned
        ? [assigned]
        : []
  ).map(({ id, name }) => ({ id, name }));
  const filter = { eventId: { $in: events.map((e) => e.id) } };
  const [rows, people] = await Promise.all([
    tasks().find(filter).sort({ due: 1, _id: 1 }).toArray(),
    operators().find(filter).toArray(),
  ]);
  const active = new Map(
    people.filter((p) => p.userId).map((p) => [p._id, p.eventId]),
  );
  return {
    events,
    operators: people
      .filter((p) => p.userId || (p.expires && p.expires > new Date()))
      .map(operatorView),
    tasks: rows.map((row) => ({
      ...taskView(row),
      operator: active.get(row.operator) === row.eventId ? row.operator : "",
    })),
  };
}
export async function changeTask(
  user: Identity,
  data: FormData,
  grantInvitations = false,
) {
  const eventId = String(data.get("event") ?? ""),
    id = String(data.get("id") ?? "");
  const operation = data.get("operation"),
    version = Number(data.get("version"));
  if (grantInvitations && (operation !== "create" || !data.get("operator")))
    throw new TaskError("Select an operator for the invitation task.");
  if (
    !z.uuid().safeParse(id).success ||
    !z.uuid().safeParse(eventId).success ||
    !Number.isSafeInteger(version) ||
    version < 0
  )
    throw new TaskError("Invalid task reference.");
  const filter = { _id: id, eventId, version };
  if (operation === "operator-status") {
    const [event, member] = await Promise.all([
      taskEvent(eventId),
      operators().findOne({ eventId, userId: user.id }),
    ]);
    const status = z
      .enum(["In Progress", "Completed"])
      .safeParse(data.get("status"));
    if (!event || !member || !status.success)
      throw new TaskError("You can only update your assigned tasks.");
    const result = await tasks().updateOne(
      { ...filter, operator: member._id, status: { $ne: "Completed" } },
      { $set: { status: status.data }, $inc: { version: 1 } },
    );
    if (!result.matchedCount) throw new TaskError(changed);
    return;
  }
  await manager(user.id, eventId);
  if (operation === "delete") {
    if (!(await tasks().deleteOne(filter)).deletedCount)
      throw new TaskError(changed);
    return;
  }
  if (operation === "status") {
    const status = z.enum(taskStatuses).parse(data.get("status"));
    if (
      !(
        await tasks().updateOne(filter, {
          $set: { status },
          $inc: { version: 1 },
        })
      ).matchedCount
    )
      throw new TaskError(changed);
    return;
  }
  if (operation !== "create" && operation !== "assign")
    throw new TaskError("Unknown task action.");
  const operator = z
    .union([z.literal(""), z.uuid()])
    .parse(data.get("operator"));
  const details =
    operation === "create" ? taskSchema.parse(Object.fromEntries(data)) : null;
  const creationKey = details
    ? digest(JSON.stringify([user.id, details]))
    : undefined;
  try {
    await mongoClient().withSession((session) =>
      session.withTransaction(async () => {
        if (
          details &&
          (await tasks().findOne(
            { _id: id, eventId, creationKey },
            { session },
          ))
        )
          return;
        if (operator) {
          const eligible = await operators().findOneAndUpdate(
            { _id: operator, eventId, userId: { $exists: true } },
            {
              $inc: { assignmentRevision: 1 },
              ...(grantInvitations
                ? { $addToSet: { permissions: "invites" as const } }
                : {}),
            },
            { session },
          );
          if (!eligible)
            throw new TaskError("Select an active operator for this event.");
        }
        if (details) {
          await tasks().insertOne(
            {
              ...details,
              _id: id,
              eventId,
              creationKey,
              version: 0,
              status: "To Do",
            },
            { session },
          );
          return;
        }
        if (
          !(
            await tasks().updateOne(
              filter,
              { $set: { operator }, $inc: { version: 1 } },
              { session },
            )
          ).matchedCount
        )
          throw new TaskError(changed);
      }),
    );
  } catch (e) {
    if (!details || !(e instanceof MongoServerError && e.code === 11000))
      throw e;
    if (!(await tasks().findOne({ _id: id, eventId, creationKey })))
      throw new TaskError(changed);
  }
}
export async function manageOperator(user: Identity, data: FormData) {
  const eventId = String(data.get("event") ?? ""),
    id = String(data.get("id") ?? "");
  const event = await manager(user.id, eventId);
  const operation = data.get("operation");
  if (operation === "invite") {
    const email = String(data.get("email") ?? "")
      .trim()
      .toLowerCase();
    const invalid = emailError(email);
    if (invalid || email === user.email.toLowerCase())
      throw new TaskError(invalid || "Enter the operator’s email address.");
    const key = digest(eventId + "|" + email);
    const tokenId =
      key.slice(0, 8) +
      "-" +
      key.slice(8, 12) +
      "-4" +
      key.slice(13, 16) +
      "-8" +
      key.slice(17, 20) +
      "-" +
      key.slice(20, 32);
    const token = tokenId + "." + randomBytes(32).toString("hex"),
      hash = digest(token);
    const url = new URL(
      "/operator-invite/" + token,
      process.env.BETTER_AUTH_URL,
    );
    const expires = new Date(Date.now() + 7 * 86400000);
    if (
      await operators().findOne({
        eventId,
        email,
        $or: [{ userId: { $exists: true } }, { expires: { $gt: new Date() } }],
      })
    )
      throw new TaskError(
        "This address already has an active or pending invitation.",
      );
    // A single identifier per event and email prevents duplicate invitations during a race.
    try {
      await operators().updateOne(
        {
          _id: tokenId,
          eventId,
          email,
          userId: { $exists: false },
          $or: [
            { expires: { $lte: new Date() } },
            { expires: { $exists: false } },
          ],
        },
        {
          $set: { digest: hash, expires },
          $setOnInsert: { name: email, permissions: [] },
        },
        { upsert: true },
      );
    } catch (e) {
      if (e instanceof MongoServerError && e.code === 11000)
        throw new TaskError(changed);
      throw e;
    }
    try {
      const message = renderInvitation({
        subject: "Help with " + event.name,
        heading: "You've been invited to help with an event.",
        intro:
          user.name +
          " has invited you to be an operator for " +
          event.name +
          ".",
        details: [event.name, "Operator"],
        description:
          "You can work on your assigned tasks and use the permissions granted to you.",
        action: "Accept Operator Invitation",
        url: url.href,
        note: "Sign in with " + email + " to accept within seven days.",
      });
      await sendAccountEmail(
        email,
        message.subject,
        message.text,
        message.html,
      );
    } catch {
      await operators().deleteOne({
        digest: hash,
        eventId,
        userId: { $exists: false },
      });
      throw new TaskError(
        "The invitation email could not be sent. Please try again.",
      );
    }
    return;
  }
  const filter = { _id: id, eventId };
  if (operation === "permission") {
    const permission = permissionSchema.parse(data.get("permission"));
    const change =
      data.get("granted") === "1"
        ? { $addToSet: { permissions: permission } }
        : { $pull: { permissions: permission } };
    if (
      !(
        await operators().updateOne(
          { ...filter, userId: { $exists: true } },
          change,
        )
      ).matchedCount
    )
      throw new TaskError(changed);
    return;
  }
  if (operation !== "revoke") throw new TaskError("Unknown operator action.");
  await mongoClient().withSession((session) =>
    session.withTransaction(async () => {
      if (!(await operators().deleteOne(filter, { session })).deletedCount)
        throw new TaskError(changed);
      await tasks().updateMany(
        { eventId, operator: id },
        { $set: { operator: "" }, $inc: { version: 1 } },
        { session },
      );
    }),
  );
}
function inviteFilter(token: string) {
  return {
    _id: token.split(".")[0],
    digest: digest(token),
    expires: { $gt: new Date() },
    userId: { $exists: false },
  };
}
export async function operatorInvitation(token: string) {
  if (!operatorTokenPattern.test(token)) return null;
  const row = await operators().findOne(inviteFilter(token));
  if (!row) return null;
  const event = await taskEvent(row.eventId);
  return event ? { event: event.name, email: row.email } : null;
}
export async function acceptOperator(user: Identity, token: string) {
  const invite = await operatorInvitation(token);
  if (!invite || invite.email !== user.email.toLowerCase())
    throw new TaskError(
      "Sign in with the invited email to accept an active invitation.",
    );
  if (
    !(
      await operators().updateOne(
        { ...inviteFilter(token), email: invite.email },
        {
          $set: { userId: user.id, name: user.name },
          $unset: { digest: "", expires: "" },
        },
      )
    ).matchedCount
  )
    throw new TaskError(changed);
}
export async function hasOperatorWorkspace(userId: string) {
  const memberships = await operators()
    .find({ userId }, { projection: { eventId: 1 } })
    .toArray();
  return (
    await Promise.all(memberships.map((row) => taskEvent(row.eventId)))
  ).some(Boolean);
}

export async function operatorEventIds(userId: string) {
  return (
    await operators()
      .find({ userId }, { projection: { eventId: 1 } })
      .toArray()
  ).map((member) => member.eventId);
}

export async function workspaceTaskSummaries(eventIds: string[]) {
  return (
    await tasks()
      .find({ eventId: { $in: eventIds } })
      .sort({ due: 1, _id: 1 })
      .toArray()
  ).map((task) => ({
    id: task._id,
    eventId: task.eventId,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    due: task.due,
  }));
}

export async function workspaceOperatorSummaries(eventIds: string[]) {
  return (
    await operators()
      .find({ eventId: { $in: eventIds }, userId: { $exists: true } })
      .toArray()
  ).map((member) => ({
    eventId: member.eventId,
    name: member.name.includes("@") ? "Operator" : member.name,
    permissions: member.permissions,
  }));
}
export async function guestOperatorPermissions(
  userId: string,
  eventId: string,
) {
  const member = await operators().findOne({ userId, eventId });
  return member ? member.permissions : null;
}
export async function teamOperators(
  userId: string,
  scope: { weddingId: string } | { eventId: string },
) {
  // taskBoard validates admin access to the wedding or assignment to the event.
  const board = await taskBoard(userId, scope);
  const rows = await operators()
    .find({
      eventId: { $in: board.events.map((event) => event.id) },
    })
    .toArray();
  const now = Date.now();
  return {
    events: board.events,
    operators: rows.map((row) => ({
      ...operatorView(row),
      status: row.userId
        ? ("Active" as const)
        : row.expires && row.expires.getTime() <= now
          ? ("Expired" as const)
          : ("Pending" as const),
    })),
  };
}

export async function photoOperatorEventIds(userId: string) {
  return (
    await operators().find({ userId, permissions: "photos" }).toArray()
  ).map((member) => member.eventId);
}
export async function eventGuestOperators(eventId: string) {
  const members = await operators()
    .find({ eventId, userId: { $exists: true } })
    .toArray();
  return members.map((member) => ({
    id: member._id,
    name: member.name,
    email: member.email,
    canInvite: member.permissions.includes("invites"),
  }));
}

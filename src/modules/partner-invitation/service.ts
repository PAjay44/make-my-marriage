import { createHash, randomBytes } from "node:crypto";
import { MongoServerError } from "mongodb";
import { sendAccountEmail } from "@/integrations/account-email";
import { renderInvitation } from "@/integrations/invitation-template";
import { mongoClient } from "@/lib/mongodb";
import {
  canOpenAdminWorkspace,
  addWeddingAdmin,
} from "@/modules/membership/service";
import { openWorkspace } from "@/modules/wedding/service";
import { emailError } from "@/modules/auth/validation";
import { invitations, type PartnerInvite } from "./repository";
import { isPartnerToken } from "./link";

type User = { id: string; email: string; name: string };
export class InvitationError extends Error {}
const stale = "This invitation has changed. Refresh the page and try again.";
function active(i: PartnerInvite | null) {
  return i?.status === "pending" && i.expires.getTime() > Date.now();
}
export async function dashboardInvite(userId: string, id: string) {
  if (!(await canOpenAdminWorkspace(userId, id))) return null;
  const row = await invitations().findOne({ _id: id });
  if (!row || (row.status === "pending" && !active(row))) return null;
  return {
    email: row.email,
    status: row.status,
    revision: row.sentAt.toISOString(),
  };
}
export async function manageInvite(
  user: User,
  id: string,
  action: "send" | "resend" | "cancel",
  email: string,
  revision: string,
) {
  const wedding = await openWorkspace(user.id, id);
  if (!wedding || wedding.createdByUserId !== user.id)
    throw new InvitationError("Only the wedding creator can invite a partner.");
  const old = await invitations().findOne({ _id: id });
  if (old?.status === "joined")
    throw new InvitationError("Your partner has already joined.");
  if (action !== "send" && (!old || old.sentAt.toISOString() !== revision))
    throw new InvitationError(stale);
  const filter = { _id: id, digest: old?.digest, status: "pending" as const };
  if (action === "cancel") {
    if (!(await invitations().deleteOne(filter)).deletedCount)
      throw new InvitationError(stale);
    return;
  }
  if (action === "send" && active(old))
    throw new InvitationError(
      "Manage or cancel your pending invitation first.",
    );
  if (action === "resend" && old && Date.now() - old.sentAt.getTime() < 60000)
    throw new InvitationError("Please wait one minute before resending.");
  const to = (action === "resend" && old ? old.email : email)
    .trim()
    .toLowerCase();
  const invalid = emailError(to);
  if (invalid) throw new InvitationError(invalid);
  if (to === user.email.toLowerCase())
    throw new InvitationError("Enter your partner’s email address.");
  const token = id + "." + randomBytes(32).toString("hex");
  const url = new URL("/partner-invite/" + token, process.env.BETTER_AUTH_URL)
    .href;
  const row: PartnerInvite = {
    _id: id,
    email: to,
    inviter: user.name,
    wedding: wedding.brideName + " & " + wedding.groomName,
    detail:
      new Intl.DateTimeFormat("en-IN", {
        dateStyle: "long",
        timeZone: "UTC",
      }).format(new Date(wedding.weddingDate)) +
      " · " +
      wedding.location,
    digest: hash(token),
    status: "pending",
    sentAt: new Date(),
    expires: new Date(Date.now() + 7 * 86400000),
  };
  if (old) {
    if (!(await invitations().replaceOne(filter, row)).matchedCount)
      throw new InvitationError(stale);
  } else {
    try {
      await invitations().insertOne(row);
    } catch (e) {
      if (e instanceof MongoServerError && e.code === 11000)
        throw new InvitationError(stale);
      throw e;
    }
  }
  try {
    const message = renderInvitation({
      subject: "Partner invitation for " + row.wedding,
      heading: "Plan your wedding, together.",
      intro:
        user.name + " has invited you to join your wedding planning workspace.",
      details: [row.wedding, row.detail],
      description:
        "Together, you can manage events, guests, vendors and every detail of your big day.",
      action: "Accept Partner Invitation",
      url,
      note: "Sign in with " + to + " to accept within seven days.",
    });
    await sendAccountEmail(to, message.subject, message.text, message.html);
  } catch {
    throw new InvitationError(
      "We couldn’t send the email. Use Manage invitation to resend or cancel it.",
    );
  }
}
const hash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export async function previewInvite(token: string, userId?: string) {
  if (!isPartnerToken(token)) return null;
  const row = await invitations().findOne({
    _id: token.split(".")[0],
    digest: hash(token),
  });
  if (
    !row ||
    !(active(row) || (row.status === "joined" && row.member === userId))
  )
    return null;
  return row;
}
export async function answerInvite(
  user: User,
  token: string,
  decision: "accept" | "decline",
) {
  const invite = await previewInvite(token, user.id);
  if (!invite || invite.email !== user.email.toLowerCase())
    throw new InvitationError(
      "Sign in with the invited email and open an active invitation.",
    );
  if (invite.status === "joined") return;
  const filter = {
    _id: invite._id,
    digest: invite.digest,
    status: "pending" as const,
    expires: { $gt: new Date() },
  };
  if (decision === "decline") {
    if (!(await invitations().deleteOne(filter)).deletedCount)
      throw new InvitationError(stale);
    return;
  }
  await mongoClient().withSession((session) =>
    session.withTransaction(async () => {
      const result = await invitations().updateOne(
        filter,
        { $set: { status: "joined", member: user.id } },
        { session },
      );
      if (!result.matchedCount) {
        const alreadyJoined = await invitations().findOne(
          {
            _id: invite._id,
            digest: invite.digest,
            status: "joined",
            member: user.id,
          },
          { session, projection: { _id: 1 } },
        );
        if (alreadyJoined) return;
        throw new InvitationError(stale);
      }
      await addWeddingAdmin(invite._id, user.id, session);
    }),
  );
}

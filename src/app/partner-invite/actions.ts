"use server";
import { signedInUser } from "@/modules/auth/identity";
import {
  manageInvite,
  answerInvite,
  InvitationError,
} from "@/modules/partner-invitation/service";
export async function changeInvitation(
  id: string,
  action: "send" | "cancel" | "resend",
  email: string,
  revision: string,
) {
  const user = await signedInUser();
  if (!user) return "Sign in to manage invitations.";
  if (
    !["send", "cancel", "resend"].includes(action) ||
    typeof email !== "string" ||
    typeof id !== "string"
  )
    return "Invalid request.";
  try {
    await manageInvite(user, id, action, email, revision);
    return "";
  } catch (e) {
    return e instanceof InvitationError
      ? e.message
      : "Unable to update your invitation. Please try again.";
  }
}
export async function respondToInvitation(
  token: string,
  decision: "accept" | "decline",
) {
  const user = await signedInUser();
  if (!user) return "Sign in to respond.";
  if (decision !== "accept" && decision !== "decline")
    return "Invalid response.";
  try {
    await answerInvite(user, token, decision);
    return "";
  } catch (e) {
    if (e instanceof InvitationError) return e.message;
    console.error("Partner invitation response failed", {
      decision,
      error: e instanceof Error ? e.name : "UnknownError",
      code: e && typeof e === "object" && "code" in e ? e.code : undefined,
    });
    return "Unable to respond. Please try again.";
  }
}

"use server";
import { ZodError } from "zod";
import { signedInUser } from "@/modules/auth/identity";
import { changeGuest, GuestError, guestScope } from "@/modules/guest/service";
import {
  recordRsvp,
  sendInvitations,
  setDeadline,
} from "@/modules/guest/invitation";
import {
  changeTask,
  eventGuestOperators,
  TaskError,
} from "@/modules/task/service";

function message(error: unknown) {
  if (error instanceof GuestError || error instanceof TaskError)
    return error.message;
  if (error instanceof ZodError)
    return error.issues[0]?.message ?? "Check the form and try again.";
  console.error(
    "Guest action failed",
    error instanceof Error ? error.name : "Unknown",
  );
  return "Unable to complete this action. Please try again.";
}

export async function saveGuest(
  weddingId: string,
  scopeEvent: string | undefined,
  data: FormData,
) {
  const user = await signedInUser();
  if (!user) return { error: "Sign in to continue." };
  try {
    const operation = data.get("operation");
    if (
      operation === "send" ||
      operation === "deadline" ||
      operation === "delegate"
    ) {
      const eventId = String(data.get("event") ?? "");
      if (!eventId || (scopeEvent && eventId !== scopeEvent))
        throw new GuestError("Choose an available ceremony.");
      if (operation === "send")
        return {
          delivery: await sendInvitations(user.id, weddingId, eventId, data),
        };
      if (operation === "deadline")
        await setDeadline(user.id, weddingId, eventId, data);
      if (operation === "delegate") {
        const scope = await guestScope(user.id, weddingId, eventId);
        if (!scope.events.length || scope.role === "operator")
          throw new GuestError("You cannot delegate tasks for this ceremony.");
        const grant = data.get("grant") === "on";
        const member = (await eventGuestOperators(eventId)).find(
          (row) => row.id === data.get("operator"),
        );
        if (!member)
          throw new GuestError("Select an active operator for this ceremony.");
        data.set("operation", "create");
        data.set("version", "0");
        data.set(
          "description",
          "Send guest invitations for " + scope.events[0].name + ".",
        );
        data.set("due", "");
        data.set("priority", "Medium");
        await changeTask(user, data, grant);
      }
    } else {
      await changeGuest(user.id, weddingId, scopeEvent, data);
    }
    return {};
  } catch (error) {
    return { error: message(error) };
  }
}

export async function submitRsvp(token: string, data: FormData) {
  try {
    await recordRsvp(token, data);
    return "";
  } catch (error) {
    return message(error);
  }
}

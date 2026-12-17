"use server";
import { signedInUser } from "@/modules/auth/identity";
import { updateEvent, EventError } from "@/modules/events/service";
import { revalidatePath } from "next/cache";
export async function saveEvent(
  weddingId: string,
  id: string,
  version: number,
  action: string,
  data: FormData,
) {
  const user = await signedInUser();
  if (!user) return "Sign in to manage wedding events.";
  try {
    await updateEvent(user, weddingId, id, version, action, data);
  } catch (e) {
    if (e instanceof EventError) return e.message;
    console.error(
      "Wedding event update failed",
      e instanceof Error ? e.name : "Unknown",
    );
    return "Could not save the event. Please try again.";
  }
  revalidatePath("/weddings/" + weddingId);
  revalidatePath("/weddings/" + weddingId + "/events");
  return "";
}

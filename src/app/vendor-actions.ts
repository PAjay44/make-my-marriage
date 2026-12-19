"use server";
import { z } from "zod";
import { signedInUser } from "@/modules/auth/identity";
import { changeVendor, VendorError } from "@/modules/vendor/service";
import { searchPlaces } from "@/modules/vendor/places";

function message(error: unknown) {
  if (error instanceof VendorError) return error.message;
  if (error instanceof z.ZodError)
    return error.issues[0]?.message ?? "Check the form.";
  console.error(
    "Vendor action failed",
    error instanceof Error ? error.name : "Unknown",
  );
  return "Unable to complete the action. Please try again.";
}
export async function saveVendor(weddingId: string, data: FormData) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  try {
    await changeVendor(user.id, weddingId, data);
    return "";
  } catch (error) {
    return message(error);
  }
}
export async function findVendors(
  weddingId: string,
  category: string,
  location: string,
) {
  const user = await signedInUser();
  if (!user) return { error: "Sign in to continue.", places: [] };
  try {
    return {
      error: "",
      places: await searchPlaces(user.id, weddingId, category, location),
    };
  } catch (error) {
    return { error: message(error), places: [] };
  }
}

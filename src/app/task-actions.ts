"use server";
import { signedInUser } from "@/modules/auth/identity";
import { changeTask, manageOperator, TaskError } from "@/modules/task/service";
import { ZodError } from "zod";
export async function saveTask(data: FormData) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  try {
    if (data.get("section") === "operators") await manageOperator(user, data);
    else await changeTask(user, data);
    return "";
  } catch (e) {
    if (e instanceof TaskError) return e.message;
    if (e instanceof ZodError)
      return e.issues[0]?.message ?? "Check the form and try again.";
    console.error(
      "Task action failed",
      e instanceof Error ? e.name : "Unknown",
    );
    return "Unable to save. Please try again.";
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { signedInUser } from "@/modules/auth/identity";
import {
  selectWebsiteTemplate,
  saveWebsiteDraft,
  WebsiteError,
} from "@/modules/wedding-website/service";
import type { WebsiteContent } from "@/modules/wedding-website/schema";
import {
  publishWebsite,
  slugAvailable,
  unpublishWebsite,
} from "@/modules/wedding-website/publishing";

export async function chooseWebsiteTemplate(
  weddingId: string,
  template: string,
) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  try {
    await selectWebsiteTemplate(user.id, weddingId, template);
    revalidatePath("/weddings/" + weddingId + "/website");
    return "";
  } catch (error) {
    if (error instanceof WebsiteError) return error.message;
    console.error("Website template selection failed.");
    return "Unable to save the template. Please try again.";
  }
}

export async function checkWebsiteSlug(weddingId: string, slug: string) {
  const user = await signedInUser();
  if (!user) return { error: "Sign in to continue." };
  try {
    return { available: await slugAvailable(user.id, weddingId, slug) };
  } catch (error) {
    return {
      error:
        error instanceof WebsiteError
          ? error.message
          : "Unable to check the address.",
    };
  }
}
export async function publishWeddingSite(
  weddingId: string,
  version: number,
  slug: string,
) {
  const user = await signedInUser();
  if (!user) return { error: "Sign in to continue." };
  try {
    const address = await publishWebsite(user.id, weddingId, version, slug);
    revalidatePath("/weddings/" + weddingId + "/website");
    revalidatePath("/w/" + address);
    return { slug: address };
  } catch (error) {
    return {
      error:
        error instanceof WebsiteError
          ? error.message
          : "Unable to publish. Try again.",
    };
  }
}
export async function unpublishWeddingSite(weddingId: string, version: number) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  try {
    await unpublishWebsite(user.id, weddingId, version);
    revalidatePath("/weddings/" + weddingId + "/website");
    return "";
  } catch (error) {
    return error instanceof WebsiteError
      ? error.message
      : "Unable to unpublish. Try again.";
  }
}

export async function saveWebsite(
  weddingId: string,
  version: number,
  draft: WebsiteContent,
) {
  const user = await signedInUser();
  if (!user) return "Sign in to continue.";
  try {
    await saveWebsiteDraft(user.id, weddingId, version, draft);
    revalidatePath("/weddings/" + weddingId + "/website");
    return "";
  } catch (error) {
    if (error instanceof WebsiteError) return error.message;
    console.error("Website draft save failed.");
    return "Unable to save the draft. Please try again.";
  }
}

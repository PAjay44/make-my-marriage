import { z } from "zod";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { categories } from "./schema";
import { VendorError } from "./service";
import { createHmac, timingSafeEqual } from "node:crypto";

export type Place = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  rating?: number;
  googleMapsUri?: string;
  photo?: {
    src: string;
    authors: { displayName?: string; uri?: string; photoUri?: string }[];
  };
};
type GooglePlace = Omit<Place, "photo"> & {
  photos?: {
    name: string;
    authorAttributions?: {
      displayName?: string;
      uri?: string;
      photoUri?: string;
    }[];
  }[];
};
const photoNamePattern = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;
function signature(value: string) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("Missing authentication secret.");
  return createHmac("sha256", secret)
    .update("vendor-photo:" + value)
    .digest("base64url");
}
function photoToken(name: string, weddingId: string) {
  const payload = Buffer.from(
    JSON.stringify({ name, weddingId, expires: Date.now() + 300000 }),
  ).toString("base64url");
  return payload + "." + signature(payload);
}
export function verifyPhotoToken(
  token: string,
): { name: string; weddingId: string } | null {
  if (token.length > 2048) return null;
  const [payload, supplied, extra] = token.split(".");
  if (!payload || !supplied || extra) return null;
  const expected = Buffer.from(signature(payload));
  const actual = Buffer.from(supplied);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
    return null;
  try {
    const value = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      name: string;
      weddingId: string;
      expires: number;
    };
    return typeof value.name === "string" &&
      photoNamePattern.test(value.name) &&
      typeof value.weddingId === "string" &&
      Number.isFinite(value.expires) &&
      value.expires > Date.now()
      ? value
      : null;
  } catch {
    return null;
  }
}
export async function searchPlaces(
  userId: string,
  weddingId: string,
  category: string,
  location: string,
) {
  if (!(await canOpenAdminWorkspace(userId, weddingId)))
    throw new VendorError("Admin access is required.");
  const query = z
    .object({
      category: z.enum(categories),
      location: z.string().trim().min(2).max(150),
    })
    .parse({ category, location });
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key)
    throw new VendorError(
      "Google Places is not configured. Add a vendor manually.",
    );
  const response = await fetch(
    "https://places.googleapis.com/v1/places:searchText",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": key,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.rating,places.googleMapsUri,places.photos",
      },
      body: JSON.stringify({
        textQuery: query.category + " wedding vendors in " + query.location,
        pageSize: 10,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok)
    throw new VendorError(
      "Google Places is temporarily unavailable. Add a vendor manually or retry.",
    );
  const result = (await response.json()) as { places?: GooglePlace[] };
  return (result.places ?? []).map(({ photos, ...place }): Place => {
    const first = photos?.[0];
    return first && photoNamePattern.test(first.name)
      ? {
          ...place,
          photo: {
            src:
              "/api/vendor-photo?token=" +
              encodeURIComponent(photoToken(first.name, weddingId)),
            authors: first.authorAttributions ?? [],
          },
        }
      : place;
  });
}

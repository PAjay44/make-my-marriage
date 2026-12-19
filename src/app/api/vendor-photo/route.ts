import { signedInUser } from "@/modules/auth/identity";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { verifyPhotoToken } from "@/modules/vendor/places";

export async function GET(request: Request) {
  const user = await signedInUser();
  if (!user) return new Response(null, { status: 401 });
  const token = verifyPhotoToken(
    new URL(request.url).searchParams.get("token") ?? "",
  );
  if (!token || !(await canOpenAdminWorkspace(user.id, token.weddingId)))
    return new Response(null, { status: 403 });
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) return new Response(null, { status: 503 });
  try {
    const response = await fetch(
      "https://places.googleapis.com/v1/" +
        token.name +
        "/media?maxWidthPx=800&skipHttpRedirect=true",
      {
        headers: { "X-Goog-Api-Key": key },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      },
    );
    if (!response.ok) return new Response(null, { status: 404 });
    const { photoUri } = (await response.json()) as { photoUri?: string };
    if (!photoUri) return new Response(null, { status: 404 });
    const url = new URL(photoUri);
    if (
      url.protocol !== "https:" ||
      !(
        url.hostname.endsWith(".googleusercontent.com") ||
        url.hostname.endsWith(".ggpht.com")
      )
    )
      return new Response(null, { status: 502 });
    const image = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    const type = image.headers.get("content-type")?.split(";")[0] ?? "";
    if (!image.ok || !["image/jpeg", "image/png", "image/webp"].includes(type))
      return new Response(null, { status: 404 });
    return new Response(image.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}

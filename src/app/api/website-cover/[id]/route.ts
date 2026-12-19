import { signedInUser } from "@/modules/auth/identity";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { uploadCover } from "@/modules/wedding-website/covers";
import { WebsiteError } from "@/modules/wedding-website/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).host !== request.headers.get("host"))
      return Response.json(
        { error: "Invalid request origin." },
        { status: 403 },
      );
  } catch {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const user = await signedInUser();
  if (!user)
    return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const { id } = await params;
  if (!(await canOpenAdminWorkspace(user.id, id)))
    return Response.json({ error: "Forbidden." }, { status: 403 });
  // Bound the multipart body before parsing it, including requests without Content-Length.
  const limit = 6 * 1024 * 1024;
  if (Number(request.headers.get("content-length") || 0) > limit)
    return Response.json({ error: "Image is too large." }, { status: 413 });
  const reader = request.body?.getReader();
  if (!reader)
    return Response.json({ error: "Missing image." }, { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return Response.json({ error: "Image is too large." }, { status: 413 });
    }
    chunks.push(value);
  }
  try {
    const form = await new Response(Buffer.concat(chunks), {
      headers: { "content-type": request.headers.get("content-type") || "" },
    }).formData();
    const file = form.get("cover");
    if (!(file instanceof File))
      return Response.json({ error: "Choose a cover image." }, { status: 400 });
    return Response.json({ id: await uploadCover(user.id, id, file) });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof WebsiteError
            ? error.message
            : "Unable to upload the cover. Check storage configuration and try again.",
      },
      { status: 400 },
    );
  }
}

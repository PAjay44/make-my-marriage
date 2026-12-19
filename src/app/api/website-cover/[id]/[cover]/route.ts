import { signedInUser } from "@/modules/auth/identity";
import { canOpenAdminWorkspace } from "@/modules/membership/service";
import { coverBytes } from "@/modules/wedding-website/covers";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string; cover: string }> },
) {
  const user = await signedInUser();
  const { id, cover } = await params;
  if (!user || !(await canOpenAdminWorkspace(user.id, id)))
    return new Response(null, { status: 404 });
  const bytes = await coverBytes(id, cover);
  return bytes
    ? new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}

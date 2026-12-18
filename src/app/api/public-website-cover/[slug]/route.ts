import { publicWebsite } from "@/modules/wedding-website/publishing";
import { coverBytes } from "@/modules/wedding-website/covers";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const site = await publicWebsite(slug);
  if (!site?.content.coverId) return new Response(null, { status: 404 });
  const bytes = await coverBytes(site.weddingId, site.content.coverId);
  return bytes
    ? new Response(new Uint8Array(bytes), {
        headers: { "Content-Type": "image/webp", "Cache-Control": "no-store" },
      })
    : new Response(null, { status: 404 });
}

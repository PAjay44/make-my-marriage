import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import {
  websiteDashboard,
  WebsiteError,
} from "@/modules/wedding-website/service";
import { websiteEvents } from "@/modules/wedding-website/publishing";
import { WebsitePreview } from "@/components/website/website-preview";
export const metadata = { title: "Website Preview | Make My Marriage" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const data = await websiteDashboard(user.id, id).catch((e: unknown) => {
    if (e instanceof WebsiteError) notFound();
    throw e;
  });
  if (!data.website) redirect("/weddings/" + id + "/website/templates");
  const events = await websiteEvents(id, data.website.draft);
  return (
    <WebsitePreview
      weddingId={id}
      content={data.website.draft}
      events={events}
      published={data.website.published}
    />
  );
}

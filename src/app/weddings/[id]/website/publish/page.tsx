import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import {
  websiteDashboard,
  WebsiteError,
} from "@/modules/wedding-website/service";
import { PublishScreen } from "@/components/website/publish-screen";
export const metadata = { title: "Publish Wedding Website | Make My Marriage" };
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
  return (
    <PublishScreen
      weddingId={id}
      coupleName={data.coupleName}
      site={data.website}
      eventCount={
        data.events.filter(
          (e) =>
            e.visibility === "Public" &&
            data.website?.draft.publicEventIds.includes(e.id),
        ).length
      }
    />
  );
}

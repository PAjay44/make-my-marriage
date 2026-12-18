import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import {
  websiteDashboard,
  WebsiteError,
} from "@/modules/wedding-website/service";
import { EventSelection } from "@/components/website/event-selection";
export const metadata = { title: "Select Public Events | Make My Marriage" };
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
    <EventSelection
      weddingId={id}
      coupleName={data.coupleName}
      site={data.website}
      events={data.events}
    />
  );
}

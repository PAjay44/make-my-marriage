import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import {
  websiteDashboard,
  WebsiteError,
} from "@/modules/wedding-website/service";
import { WebsiteEditor } from "@/components/website/website-editor";

export const metadata = { title: "Website Editor | Make My Marriage" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const data = await websiteDashboard(user.id, id).catch((error: unknown) => {
    if (error instanceof WebsiteError) notFound();
    throw error;
  });
  if (!data.website) redirect("/weddings/" + id + "/website/templates");
  return (
    <WebsiteEditor weddingId={id} site={data.website} events={data.events} />
  );
}

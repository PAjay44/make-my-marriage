import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import {
  websiteDashboard,
  WebsiteError,
} from "@/modules/wedding-website/service";
import { WebsiteDashboard } from "@/components/website/website-dashboard";

export const metadata = { title: "Wedding Website | Make My Marriage" };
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
  return <WebsiteDashboard weddingId={id} data={data} />;
}

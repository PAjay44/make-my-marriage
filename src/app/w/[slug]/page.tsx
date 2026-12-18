import { Suspense } from "react";
import { connection } from "next/server";
import { publicWebsite } from "@/modules/wedding-website/publishing";
import { SiteView } from "@/components/website/site-view";

export const metadata = {
  title: "Wedding Website",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<p>Loading wedding website.</p>}>
      <Website params={params} />
    </Suspense>
  );
}
async function Website({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const site = await publicWebsite(slug);
  if (!site)
    return (
      <main className="mx-auto max-w-lg px-6 py-24 text-center font-home-body">
        <h1 className="font-home-display text-4xl">
          This wedding website is unavailable
        </h1>
        <p className="mt-3 text-home-muted">
          The couple has not published this page or has unpublished it. Please
          check your personal invitation.
        </p>
      </main>
    );
  return (
    <SiteView
      content={site.content}
      events={site.events}
      coverUrl={
        site.content.coverId ? "/api/public-website-cover/" + slug : undefined
      }
    />
  );
}

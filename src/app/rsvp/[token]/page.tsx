import { Suspense } from "react";
import { connection } from "next/server";
import { RsvpScreen } from "@/components/guest/rsvp-screen";
import { publicInvitation } from "@/modules/guest/invitation";

export const metadata = {
  title: "Private Event Invitation | Make My Marriage",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default function Page(props: PageProps<"/rsvp/[token]">) {
  return (
    <Suspense fallback={<p className="p-6">Loading your invitation.</p>}>
      <Invitation {...props} />
    </Suspense>
  );
}
async function Invitation({ params }: PageProps<"/rsvp/[token]">) {
  await connection();
  const { token } = await params;
  return (
    <RsvpScreen token={token} invitation={await publicInvitation(token)} />
  );
}

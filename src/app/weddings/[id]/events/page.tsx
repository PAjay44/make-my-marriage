import { Suspense } from "react";
import { requireUser } from "@/modules/auth/identity";
import { listEvents } from "@/modules/events/service";
import { EventsScreen } from "@/components/events/events-screen";
export const metadata = { title: "Wedding Events | Make My Marriage" };
export default function Page(props: PageProps<"/weddings/[id]/events">) {
  return (
    <Suspense fallback={<p className="p-6">Loading wedding events…</p>}>
      <Itinerary {...props} />
    </Suspense>
  );
}
async function Itinerary({
  params,
  searchParams,
}: PageProps<"/weddings/[id]/events">) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const events = await listEvents(user.id, id);
  return (
    <EventsScreen
      weddingId={id}
      events={events}
      create={query.create === "1"}
      selected={typeof query.event === "string" ? query.event : undefined}
      manage={query.manager === "1"}
    />
  );
}

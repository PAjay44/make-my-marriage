import { ManagerSignOut } from "@/components/events/manager-sign-out";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { assignedEvent } from "@/modules/events/service";
export default function Page(props: PageProps<"/managed-events/[id]">) {
  return (
    <Suspense fallback={<p>Loading ceremony…</p>}>
      <Ceremony {...props} />
    </Suspense>
  );
}
async function Ceremony({ params }: PageProps<"/managed-events/[id]">) {
  const user = await requireUser();
  const event = await assignedEvent(user.id, (await params).id);
  if (!event) notFound();
  return (
    <main className="min-h-dvh bg-home-surface p-6 font-home-body text-home-ink">
      <section className="mx-auto max-w-xl space-y-4 rounded-2xl border border-home-line bg-white p-7">
        <p className="home-eyebrow">Event manager</p>
        <h1 className="font-home-display text-4xl">{event.name}</h1>
        <p>
          {event.date} · {event.start} – {event.end}
        </p>
        <p>
          {event.venue}, {event.city}
        </p>
        {event.dress && <p>Dress code · {event.dress}</p>}
        {event.notes && <p>{event.notes}</p>}
        <Link href="/weddings" className="block underline">
          My workspaces
        </Link>
        <Link
          href={"/managed-events/" + event.id + "/tasks"}
          className="block rounded-lg bg-home-primary px-4 py-3 text-center text-white"
        >
          Event Tasks
        </Link>
        <Link href={"/event-guests/" + event.id} className="block underline">
          Guests &amp; Invitations
        </Link>
        <Link
          href={"/managed-events/" + event.id + "/team"}
          className="block underline"
        >
          Team &amp; Permissions
        </Link>
        <Link
          href={"/managed-events/" + event.id + "/vendors"}
          className="block underline"
        >
          Vendors &amp; Payments
        </Link>
        <Link href="/my-photos" className="block underline">
          Photo Albums
        </Link>
        <ManagerSignOut />
      </section>
    </main>
  );
}

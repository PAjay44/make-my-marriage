import Link from "next/link";
import { TeamVendorOverview } from "./vendor-overview";
import { TeamWebsiteOverview } from "./website-overview";
import { TeamAlbumCard } from "@/components/gallery/team-album-card";
import type { teamWorkspace } from "@/modules/team-workspace/service";

import {
  workspaceHref,
  workspaceSections,
  type WorkspaceSection as Section,
} from "./workspace-navigation";
import { TeamWorkspaceShell } from "./workspace-shell";

type Data = NonNullable<Awaited<ReturnType<typeof teamWorkspace>>>;
const card = "rounded-xl border border-home-line bg-white p-5 sm:p-6";
const action =
  "inline-flex min-h-10 items-center justify-center rounded-lg bg-home-primary px-4 text-sm font-semibold text-white hover:bg-home-primary-hover";
const secondary =
  "inline-flex min-h-10 items-center justify-center rounded-lg border border-home-line bg-white px-4 text-sm font-medium text-home-primary hover:border-home-primary";
const date = (value: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value.slice(0, 10) + "T00:00:00Z"));

export function TeamWorkspace({
  id,
  userName,
  section,
  data,
}: {
  id: string;
  userName: string;
  section: Section;
  data: Data;
}) {
  const {
    access,
    wedding,
    events,
    tasks,
    guests,
    vendors,
    operators,
    website,
    permissions,
    albums,
  } = data;
  const href = (key: Section) => workspaceHref(id, key);
  const title = workspaceSections.find((item) => item.key === section)!.label;
  const eventName = (eventId: string) =>
    events.find((event) => event.id === eventId)?.name ?? "Event";
  const managed = (eventId: string) => access.managedIds.includes(eventId);
  const right = (eventId: string, names: string[]) =>
    managed(eventId) ||
    permissions.some(
      (p) => p.id === eventId && p.rights.some((r) => names.includes(r)),
    );
  const taskLink = (eventId: string) =>
    managed(eventId)
      ? "/managed-events/" + eventId + "/tasks"
      : "/my-tasks?wedding=" + id;
  const eventActions = (eventId: string) => {
    if (!access.eventIds.includes(eventId)) return null;
    return (
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className={action} href={taskLink(eventId)}>
          {managed(eventId) ? "Manage tasks" : "My tasks"}
        </Link>
        {right(eventId, ["guests", "invites", "rsvps"]) && (
          <Link className={secondary} href={"/event-guests/" + eventId}>
            Guests
          </Link>
        )}
        {right(eventId, ["vendors", "payments"]) && (
          <Link
            className={secondary}
            href={"/managed-events/" + eventId + "/vendors"}
          >
            Vendors
          </Link>
        )}
        {managed(eventId) && (
          <Link
            className={secondary}
            href={"/managed-events/" + eventId + "/team"}
          >
            Manage team
          </Link>
        )}
      </div>
    );
  };
  const assigned = events.filter((event) => access.eventIds.includes(event.id));
  const completed = tasks.filter((task) => task.status === "Completed").length;
  const rsvps = guests
    .flatMap((guest) => guest.ceremonies)
    .filter((c) => c.response);

  return (
    <TeamWorkspaceShell
      id={id}
      weddingName={wedding.name}
      userName={userName}
      role={access.role}
      active={section}
    >
      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 sm:px-8">
        <div>
          <p className="home-eyebrow">
            {section === "dashboard" ? "Team workspace" : "Wedding overview"}
          </p>
          <h1 className="mt-1 font-home-display text-4xl sm:text-5xl">
            {title}
          </h1>
          <p className="mt-2 text-home-muted">
            {section === "dashboard"
              ? "View wedding plans and manage the work assigned to you."
              : "Wedding-wide overview. Editing is available through your assigned work."}
          </p>
        </div>
        {section === "dashboard" && (
          <>
            <section className="rounded-2xl border border-home-line bg-[#e3ebe1] p-6 sm:p-8">
              <p className="text-xs font-semibold tracking-widest text-home-primary uppercase">
                Wedding workspace
              </p>
              <h2 className="mt-2 font-home-display text-3xl sm:text-4xl">
                {wedding.name}
              </h2>
              <p className="mt-2 text-home-muted">
                {date(wedding.date)} · {wedding.location}
              </p>
            </section>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                ["Events", events.length, "events"],
                ["Tasks completed", completed + " / " + tasks.length, "tasks"],
                ["Guest responses", rsvps.length, "guests"],
                ["Vendors", vendors.length, "vendors"],
              ].map(([label, value, key]) => (
                <Link
                  key={key}
                  href={href(key as Section)}
                  className={card + " hover:border-home-primary"}
                >
                  <p className="text-sm text-home-muted">{label}</p>
                  <p className="mt-2 font-home-display text-3xl">{value}</p>
                </Link>
              ))}
            </div>
            <section className="space-y-3">
              <h2 className="font-home-display text-3xl">
                Your assigned events
              </h2>
              {assigned.map((event) => (
                <article key={event.id} className={card}>
                  <h3 className="font-home-display text-2xl">{event.name}</h3>
                  <p className="mt-1 text-sm text-home-muted">
                    {date(event.date)} · {event.venue}, {event.city}
                  </p>
                  {eventActions(event.id)}
                </article>
              ))}
            </section>
          </>
        )}
        {section === "events" && (
          <div className="grid gap-4 xl:grid-cols-2">
            {events.map((event) => (
              <article key={event.id} className={card}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-home-display text-2xl">{event.name}</h2>
                  <span className="rounded-full bg-home-green-soft px-3 py-1 text-xs text-home-primary">
                    {event.status}
                  </span>
                </div>
                <p className="mt-3 text-home-muted">
                  {date(event.date)} · {event.start}–{event.end}
                </p>
                <p className="mt-1 text-home-muted">
                  {event.venue}, {event.city}
                </p>
                {event.dress && (
                  <p className="mt-1 text-sm text-home-muted">
                    Dress code · {event.dress}
                  </p>
                )}
                {event.notes && (
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {event.notes}
                  </p>
                )}
                {eventActions(event.id)}
              </article>
            ))}
          </div>
        )}
        {section === "tasks" && (
          <section className="space-y-3">
            {access.role === "operator" && (
              <Link href={"/my-tasks?wedding=" + id} className={action}>
                Update my assigned tasks
              </Link>
            )}
            {assigned
              .filter((e) => managed(e.id))
              .map((e) => (
                <Link key={e.id} href={taskLink(e.id)} className={secondary}>
                  Manage {e.name} tasks
                </Link>
              ))}
            {tasks.map((task) => (
              <article key={task.id} className={card}>
                <p className="text-xs font-semibold tracking-wide text-home-muted uppercase">
                  {eventName(task.eventId)}
                </p>
                <h2 className="mt-1 font-home-display text-2xl">
                  {task.title}
                </h2>
                <p className="mt-2 text-sm text-home-muted">
                  {task.status} · {task.priority} priority
                  {task.due ? " · Due " + task.due.replace("T", " ") : ""}
                </p>
                {task.description && (
                  <p className="mt-2 whitespace-pre-wrap text-sm">
                    {task.description}
                  </p>
                )}
              </article>
            ))}
            {!tasks.length && (
              <p className={card}>No tasks have been added yet.</p>
            )}
          </section>
        )}
        {section === "guests" && (
          <section className="space-y-3">
            {assigned
              .filter((e) => right(e.id, ["guests", "invites", "rsvps"]))
              .map((e) => (
                <Link
                  key={e.id}
                  href={"/event-guests/" + e.id}
                  className={secondary}
                >
                  {e.name} guest tools
                </Link>
              ))}
            {guests.map((guest) => (
              <article key={guest.id} className={card}>
                <h2 className="font-home-display text-2xl">{guest.name}</h2>
                {guest.ceremonies.map((c) => (
                  <p key={c.eventId} className="mt-1 text-sm text-home-muted">
                    {eventName(c.eventId)} · {c.response ?? c.delivery}
                  </p>
                ))}
              </article>
            ))}
            {!guests.length && (
              <p className={card}>No guests have been added yet.</p>
            )}
          </section>
        )}
        {section === "team" && (
          <section className="space-y-3">
            {assigned
              .filter((e) => managed(e.id))
              .map((e) => (
                <Link
                  key={e.id}
                  href={"/managed-events/" + e.id + "/team"}
                  className={secondary}
                >
                  Manage {e.name} team
                </Link>
              ))}
            {events.map((e) => (
              <article key={e.id} className={card}>
                <h2 className="font-home-display text-2xl">{e.name}</h2>
                <p className="mt-2 text-sm text-home-muted">
                  {e.managerId
                    ? "Event manager assigned"
                    : "No event manager assigned"}
                </p>
                {operators
                  .filter((o) => o.eventId === e.id)
                  .map((o, i) => (
                    <p key={i} className="mt-1 text-sm">
                      {o.name} · Operator
                    </p>
                  ))}
              </article>
            ))}
          </section>
        )}
        {section === "vendors" && (
          <TeamVendorOverview
            vendors={vendors}
            events={events.map(({ id, name }) => ({ id, name }))}
            tools={assigned
              .filter((e) => right(e.id, ["vendors", "payments"]))
              .map(({ id, name }) => ({ id, name }))}
          />
        )}
        {section === "website" && <TeamWebsiteOverview site={website} />}
        {section === "dashboard" && albums.some((album) => album.count > 0) && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-home-display text-3xl">
                Wedding photo albums
              </h2>
              <Link className={secondary} href={href("photos")}>
                View all albums
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {albums
                .filter((album) => album.count > 0)
                .slice(0, 3)
                .map((album) => (
                  <TeamAlbumCard key={album.id} weddingId={id} album={album} />
                ))}
            </div>
          </section>
        )}
        {section === "photos" && (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {albums.map((album) => (
              <TeamAlbumCard key={album.id} weddingId={id} album={album} />
            ))}
            {!albums.length && (
              <p className={card}>No events have been added yet.</p>
            )}
          </section>
        )}
        {section === "details" && (
          <section className={card}>
            <h2 className="font-home-display text-2xl">{wedding.name}</h2>
            <p className="mt-2">
              {date(wedding.date)} · {wedding.location}
            </p>
            {wedding.description && (
              <p className="mt-3 text-home-muted">{wedding.description}</p>
            )}
          </section>
        )}
      </main>
    </TeamWorkspaceShell>
  );
}

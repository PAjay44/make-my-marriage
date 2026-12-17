import Link from "next/link";
import type { EventView } from "@/modules/events/schema";
import { PartnerInvite, type PartnerStatus } from "./partner-invite";
import { Icon, type IconName } from "@/components/homepage/icons";
import type { Wedding } from "@/modules/wedding/repository";
const steps: [IconName, string, string, string][] = [
  [
    "calendar",
    "Create your first event",
    "Add your ceremonies, dates, locations and event details.",
    "Add event",
  ],
  [
    "people",
    "Invite your partner",
    "Send a co-admin invitation so your partner can help manage the wedding.",
    "Invite partner",
  ],
  [
    "mail",
    "Build your guest directory",
    "Add guests and organize invitations when your events are ready.",
    "Add guests",
  ],
  [
    "people",
    "Coordinate your team",
    "Invite event managers and operators once events exist.",
    "Manage team",
  ],
];
const stats: [string, string, IconName][] = [
  ["Events", "0", "calendar"],
  ["Guests", "0", "people"],
  ["Tasks", "Not started", "task"],
  ["Vendor Bookings", "0", "wallet"],
];
const card = "rounded-lg border border-home-line bg-white p-5 lg:p-6";
function EmptyPanel({
  title,
  icon,
  message,
  detail,
}: {
  title: string;
  icon: IconName;
  message: string;
  detail: string;
}) {
  return (
    <section className={card}>
      <h2 className="font-medium">{title}</h2>
      <div className="mt-4 flex flex-col items-center rounded-md border border-dashed border-home-line bg-home-paper px-5 py-6 text-center">
        <Icon name={icon} className="mb-3 size-6 text-home-muted" />
        <p className="font-medium">{message}</p>
        <p className="mt-1 text-sm text-home-muted">{detail}</p>
      </div>
    </section>
  );
}
export function EmptyDashboard({
  wedding: w,
  invite,
  events,
}: {
  wedding: Wedding;
  invite: PartnerStatus;
  events: EventView[];
}) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: w.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const eventsUrl = "/weddings/" + w._id + "/events";
  const upcoming = events.filter((e) => e.date >= today).slice(0, 3);
  const days = Math.round(
    (Date.parse(w.weddingDate) - Date.parse(today)) / 86400000,
  );
  const date = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(w.weddingDate));
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 px-4 py-5 lg:px-8 lg:py-6">
      <div className="flex items-center justify-between lg:hidden">
        <span className="text-xl font-medium">Overview</span>
        <span className="text-xs text-home-muted">Wedding Admin</span>
      </div>
      <section className="flex flex-col justify-between gap-4 rounded-lg bg-home-primary p-5 text-white lg:flex-row lg:items-center lg:px-7">
        <div className="min-w-0">
          <p className="text-xs tracking-[.14em] uppercase text-white/75">
            Your wedding
          </p>
          <h1 className="my-1 break-words font-home-display text-4xl lg:text-5xl">
            {w.brideName} &amp; {w.groomName}
          </h1>
          <p className="break-words text-sm text-white/80">
            {w.description || "Your celebration, thoughtfully organized."}
          </p>
        </div>
        <div className="shrink-0 space-y-2 text-sm lg:max-w-[40%]">
          <p className="flex items-center gap-2">
            <Icon name="calendar" />
            {date}
            {days >= 0 && (
              <span className="rounded-full bg-white/15 px-2 py-1 text-xs">
                {days === 0 ? "Today" : days + " days"}
              </span>
            )}
          </p>
          <p className="flex items-center gap-2 break-words">
            <Icon name="pin" className="size-5 shrink-0" />
            {w.location}
          </p>
        </div>
      </section>
      <div className="grid gap-5 lg:grid-cols-12">
        <section
          className={
            card +
            " flex flex-col items-start justify-between gap-6 lg:col-span-5"
          }
        >
          <div>
            <span className="inline-flex rounded-md bg-home-green-soft p-3 text-home-primary">
              <Icon name="calendar" />
            </span>
            <h2 className="mt-4 font-home-display text-3xl">
              {events.length
                ? "Your wedding itinerary."
                : "Your wedding workspace is ready."}
            </h2>
            <p className="mt-2 text-sm leading-6 text-home-muted">
              {events.length
                ? "Review ceremony times, venues and event managers."
                : "Start with your first ceremony and invite your partner to plan together."}
            </p>
          </div>
          <Link
            href={events.length ? eventsUrl : eventsUrl + "?create=1"}
            className="rounded bg-home-primary px-5 py-3 text-sm font-medium text-white"
          >
            {events.length ? "Open events" : "＋ Create First Event"}
          </Link>
        </section>
        <section className={card + " order-3 lg:order-none lg:col-span-7"}>
          <h2 className="font-medium">Get started with your wedding</h2>
          <p className="mt-1 text-xs text-home-muted">Recommended steps</p>
          <ol className="mt-4 divide-y divide-home-line border-y border-home-line">
            {steps.map(([icon, title, desc, action], i) => (
              <li key={title} className="flex gap-3 py-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded border border-home-line bg-home-paper text-home-primary">
                  <Icon
                    name={
                      action === "Invite partner"
                        ? invite?.status === "joined"
                          ? "task"
                          : invite
                            ? "clock"
                            : "personAdd"
                        : icon
                    }
                  />
                </span>
                {action === "Invite partner" ? (
                  <PartnerInvite
                    id={w._id}
                    wedding={w.brideName + " & " + w.groomName}
                    detail={date + " · " + w.location}
                    invite={invite}
                  />
                ) : (
                  <div className="flex min-w-0 flex-1 flex-col gap-1 xl:flex-row xl:items-center xl:justify-between">
                    <div>
                      <h3 className="text-sm font-semibold">
                        {String(i + 1).padStart(2, "0")} — {title}
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-home-muted">
                        {desc}
                      </p>
                    </div>
                    {action === "Add event" ? (
                      <Link
                        href={eventsUrl + "?create=1"}
                        className="text-sm font-medium text-home-primary"
                      >
                        Add event →
                      </Link>
                    ) : (
                      <button
                        disabled
                        title={action + " is coming soon"}
                        className="shrink-0 cursor-not-allowed text-left text-xs font-medium text-home-muted"
                      >
                        {action} →
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
        <section
          aria-label="Wedding summary"
          className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-12"
        >
          {stats.map(([label, value, icon]) => (
            <div
              key={label}
              className="rounded-md border border-home-line bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2 text-sm text-home-muted">
                {label}
                <Icon name={icon} className="size-4" />
              </div>
              <p className="mt-2 font-home-display text-3xl">
                {label === "Events" ? events.length : value}
              </p>
            </div>
          ))}
        </section>
      </div>
      <div className="grid gap-5 lg:grid-cols-[7fr_5fr]">
        {upcoming.length ? (
          <section className={card}>
            <h2>Upcoming Events</h2>
            {upcoming.map((e) => (
              <Link
                key={e.id}
                href={eventsUrl + "?event=" + e.id}
                className="mt-3 block rounded border border-home-line p-3"
              >
                <strong>{e.name}</strong>
                <p className="text-sm text-home-muted">
                  {e.date} · {e.start} · {e.venue}
                </p>
              </Link>
            ))}
          </section>
        ) : (
          <EmptyPanel
            title="Upcoming Events"
            icon="calendar"
            message="No upcoming events."
            detail="Add a ceremony to your wedding schedule."
          />
        )}
        <EmptyPanel
          title="Recent Activity"
          icon="bell"
          message="Nothing to show yet."
          detail="Updates from your wedding planning will appear here."
        />
      </div>
    </main>
  );
}

import type { WebsiteContent } from "@/modules/wedding-website/schema";
import type { PublicEvent } from "@/modules/wedding-website/publishing";
import { Countdown } from "./countdown";
import { InvitationAccess } from "./invitation-access";

function dateLabel(date: string) {
  if (!Number.isFinite(Date.parse(date + "T12:00:00Z")))
    return "Date to be confirmed";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
}
function timeLabel(time: string) {
  const [h, m] = time.split(":").map(Number);
  return (
    (h % 12 || 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? " AM" : " PM")
  );
}
export function SiteView({
  content,
  events,
  coverUrl,
  preview = false,
}: {
  content: WebsiteContent;
  events: PublicEvent[];
  coverUrl?: string;
  preview?: boolean;
}) {
  const cover = coverUrl || "/website-templates/" + content.template + ".webp";
  const mapQuery = encodeURIComponent(content.venue || content.location);
  return (
    <div
      className={
        "font-home-body text-home-ink " +
        (content.template === "modern-minimal" ? "bg-white" : "bg-home-paper")
      }
    >
      <nav
        aria-label="Wedding website"
        className="flex flex-wrap items-center justify-between gap-3 border-b border-home-line bg-home-paper px-5 py-4 md:px-10"
      >
        <a
          href="#home"
          className="font-home-display text-2xl text-home-primary"
        >
          {content.coupleName}
        </a>
        <div className="flex flex-wrap gap-4 text-sm text-home-muted">
          {content.story && <a href="#story">Our Story</a>}
          <a href="#events">Events</a>
          <a href="#venue">Venue</a>
          <a href="#access">RSVP &amp; Photos</a>
        </div>
      </nav>
      <section
        id="home"
        className={
          content.template === "modern-minimal"
            ? "grid min-h-[440px] md:grid-cols-2"
            : "flex min-h-[440px] flex-col items-center justify-center bg-cover bg-center px-5 py-20 text-center text-white"
        }
        style={{
          backgroundImage:
            content.template === "modern-minimal"
              ? undefined
              : "linear-gradient(#17231c66,#17231c99), url(" + cover + ")",
        }}
      >
        <div
          className={
            content.template === "modern-minimal"
              ? "flex flex-col justify-center bg-home-surface px-8 py-16 text-left text-home-primary md:px-16"
              : content.template === "classic-heritage"
                ? "border border-white/70 px-8 py-8 md:px-16"
                : ""
          }
        >
          {content.template === "classic-heritage" && (
            <p aria-hidden="true" className="mb-3 font-home-display text-4xl">
              ✧
            </p>
          )}
          <p className="text-xs font-medium tracking-[.2em] uppercase">
            {dateLabel(content.weddingDate)} · {content.location}
          </p>
          <h1 className="my-5 font-home-display text-5xl leading-tight md:text-7xl">
            {content.headline}
          </h1>
          {content.welcomeMessage && (
            <p className="max-w-xl text-base leading-7">
              {content.welcomeMessage}
            </p>
          )}
        </div>
        {content.template === "modern-minimal" && (
          <div
            aria-hidden="true"
            className="min-h-72 bg-cover bg-center"
            style={{ backgroundImage: "url(" + cover + ")" }}
          />
        )}
      </section>
      <div className="border-b border-home-line bg-home-surface px-5 py-5">
        <Countdown date={content.weddingDate} timeZone={content.timeZone} />
      </div>
      {content.story && (
        <section
          id="story"
          className="mx-auto max-w-5xl px-6 py-14 md:grid md:grid-cols-[1fr_2fr] md:gap-12 md:py-20"
        >
          <div>
            <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
              Our Story
            </p>
            <h2 className="mt-2 font-home-display text-4xl">
              {content.storyTitle || "How We Met"}
            </h2>
          </div>
          <p className="mt-4 max-w-3xl whitespace-pre-line leading-8 text-home-muted">
            {content.story}
          </p>
        </section>
      )}
      <section id="events" className="bg-home-surface px-6 py-14 md:py-20">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
            Schedule
          </p>
          <h2 className="mt-2 font-home-display text-4xl">
            Wedding Celebrations
          </h2>
          <div
            className={
              "mt-6 grid gap-4 " +
              (content.template === "classic-heritage"
                ? "mx-auto max-w-2xl"
                : "md:grid-cols-3")
            }
          >
            {events.map((event) => (
              <article
                key={event.id}
                className="rounded-xl border border-home-line bg-home-paper p-5"
              >
                <p className="text-xs font-semibold tracking-wide text-home-muted uppercase">
                  {dateLabel(event.date)} · {timeLabel(event.start)}
                </p>
                <h3 className="mt-2 font-home-display text-2xl">
                  {event.name}
                </h3>
                <p className="mt-2 text-sm text-home-muted">
                  {event.venue}, {event.city}
                </p>
                {event.dress && (
                  <p className="mt-2 text-sm text-home-muted">
                    Attire: {event.dress}
                  </p>
                )}
              </article>
            ))}
            {!events.length && (
              <p className="text-sm text-home-muted">
                No public events to display.
              </p>
            )}
          </div>
        </div>
      </section>
      <section id="venue" className="mx-auto max-w-5xl px-6 py-14 md:py-20">
        <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
          Venue &amp; Directions
        </p>
        <h2 className="mt-2 font-home-display text-4xl">
          Venue &amp; Dress Code
        </h2>
        <p className="mt-3 whitespace-pre-line text-home-muted">
          {content.venue || content.location}
        </p>
        {content.dressCode && (
          <p className="mt-2 text-home-muted">
            Dress code: {content.dressCode}
          </p>
        )}
        {!preview && (
          <a
            className="mt-4 inline-block rounded-md border border-home-line px-4 py-2 text-sm text-home-primary"
            href={"https://www.google.com/maps/search/?api=1&query=" + mapQuery}
            target="_blank"
            rel="noreferrer"
          >
            Open Directions ↗
          </a>
        )}
      </section>
      <section
        id="access"
        className="border-t border-home-line bg-home-surface px-6 py-10"
      >
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
            Invitation-only access
          </p>
          <h2 className="mt-2 font-home-display text-3xl">
            RSVP &amp; Event Photos
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-home-muted">
            Use the personal RSVP link in your invitation or your authorized
            event photo link to access these experiences.
          </p>
          {!preview && <InvitationAccess />}
        </div>
      </section>
    </div>
  );
}

import Link from "next/link";
import { Icon } from "@/components/homepage/icons";
import { templateNames } from "@/modules/wedding-website/schema";
import type { websiteDashboard } from "@/modules/wedding-website/service";
import { PublishedActions } from "./published-actions";

type Data = Awaited<ReturnType<typeof websiteDashboard>>;
export function WebsiteDashboard({
  weddingId,
  data,
}: {
  weddingId: string;
  data: Data;
}) {
  const base = "/weddings/" + weddingId + "/website";
  const site = data.website;
  const publicCount = data.events.filter(
    (e) =>
      e.visibility === "Public" &&
      (!site || site.draft.publicEventIds.includes(e.id)),
  ).length;
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(data.weddingDate + "T12:00:00Z"));
  const button =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-home-line px-4 py-2 text-sm font-medium hover:bg-home-surface";
  const primary =
    "inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-home-primary px-5 py-2 text-sm font-medium text-white hover:bg-home-primary-hover";
  return (
    <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-6 px-5 py-7 font-home-body text-home-ink lg:px-8">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[.12em] text-home-muted uppercase">
            Celebration · Public presence
          </p>
          <h1 className="mt-1 font-home-display text-4xl leading-tight">
            Wedding Website
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-home-muted">
            Create a home for {data.coupleName}&apos;s wedding story, venue
            directions, and public event schedule.
          </p>
        </div>
        {site && (
          <div className="flex flex-wrap gap-2">
            <Link className={button} href={base + "/templates"}>
              <Icon name="web" className="size-4" />
              Change Template
            </Link>
            <Link className={primary} href={base + "/edit"}>
              Edit Website
            </Link>
          </div>
        )}
      </header>
      {site ? (
        <section className="overflow-hidden rounded-xl border border-home-line bg-home-paper">
          <div className="grid lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 border-b border-home-line bg-home-surface p-5 lg:col-span-5 lg:border-r lg:border-b-0">
              <div className="overflow-hidden rounded-lg border border-home-line">
                <div className="flex items-center gap-1.5 border-b border-home-line px-3 py-2">
                  {[0, 1, 2].map((n) => (
                    <span
                      key={n}
                      className="size-2 rounded-full bg-home-line"
                    />
                  ))}
                  <span className="ml-2 truncate text-xs text-home-muted">
                    {site.slug ? "/w/" + site.slug : "Private preview"}
                  </span>
                </div>
                <div
                  className="relative flex aspect-[16/10] flex-col items-center justify-center bg-cover bg-center p-4 text-center text-white"
                  style={{
                    backgroundImage:
                      "linear-gradient(#1e2c25aa,#1e2c2577), url(/website-templates/" +
                      site.draft.template +
                      ".webp)",
                  }}
                >
                  <span className="text-[10px] tracking-[.16em] uppercase">
                    {date} · {data.location}
                  </span>
                  <span className="mt-3 font-home-display text-3xl">
                    {site.draft.coupleName}
                  </span>
                  <span className="mt-2 h-px w-10 bg-white" />
                </div>
              </div>
              <p className="text-xs text-home-muted">
                Template: {templateNames[site.draft.template]}
              </p>
            </div>
            <div className="flex flex-col gap-4 p-6 lg:col-span-7">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-home-green-soft px-3 py-1 text-home-primary">
                  {site.published ? "Published" : "Draft · Private"}
                </span>
                <span className="rounded-full border border-home-line px-3 py-1">
                  {publicCount} of {data.events.length} events public
                </span>
              </div>
              <h2 className="font-home-display text-3xl">
                {data.coupleName}&apos;s Wedding Website
              </h2>
              <p className="text-sm leading-6 text-home-muted">
                Manage your story, venue details and selected public events.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link className={button} href={base + "/edit"}>
                  Edit Website
                </Link>
                <Link className={button} href={base + "/preview"}>
                  Preview Website
                </Link>
                <Link className={button} href={base + "/events"}>
                  Public Events
                </Link>
                <Link className={primary} href={base + "/publish"}>
                  {site.published ? "Publish Changes" : "Publish Website"}
                </Link>
              </div>
              {site.published && site.slug && (
                <div className="space-y-2 border-t border-home-line pt-4">
                  <p className="break-all text-sm text-home-muted">
                    Website URL: /w/{site.slug}
                  </p>
                  {site.hasUnpublishedChanges && (
                    <p className="text-sm text-home-amber">
                      You have unpublished draft changes.
                    </p>
                  )}
                  <PublishedActions
                    weddingId={weddingId}
                    slug={site.slug}
                    version={site.version}
                  />
                </div>
              )}
            </div>
          </div>
        </section>
      ) : (
        <section className="grid overflow-hidden rounded-xl border border-home-line bg-home-paper md:grid-cols-2">
          <div className="flex min-h-56 flex-col items-center justify-center bg-[#e3e7dc] p-6 text-center">
            <Icon name="web" className="mb-3 size-8 text-home-primary" />
            <p className="text-xs tracking-[.15em] text-home-primary uppercase">
              {date}
            </p>
            <p className="mt-2 font-home-display text-3xl text-home-primary">
              {data.coupleName}
            </p>
          </div>
          <div className="flex flex-col items-start justify-center gap-3 p-6">
            <h2 className="font-home-display text-2xl">
              Create {data.coupleName}&apos;s Wedding Website
            </h2>
            <p className="text-sm leading-6 text-home-muted">
              Start with an editorial template. Your wedding details will be
              pre-filled as a private draft.
            </p>
            <Link className={primary} href={base + "/templates"}>
              Choose a Template
            </Link>
          </div>
        </section>
      )}
      <section
        className="grid gap-3 md:grid-cols-3"
        aria-label="Website privacy"
      >
        {[
          [
            "Public vs Private Events",
            "Only selected public events can appear on your website.",
            "lock",
          ],
          [
            "RSVP & Photo Protection",
            "Guests need their personal invitation or authorized photo link.",
            "shield",
          ],
          [
            "Search Engine Privacy",
            "Search engine indexing is disabled by default.",
            "web",
          ],
        ].map(([title, description, icon]) => (
          <article
            key={title}
            className="rounded-lg border border-home-line bg-home-paper p-4"
          >
            <Icon
              name={icon as "lock" | "shield" | "web"}
              className="mb-2 size-5 text-home-primary"
            />
            <h3 className="text-sm font-semibold">{title}</h3>
            <p className="mt-1 text-sm leading-5 text-home-muted">
              {description}
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}

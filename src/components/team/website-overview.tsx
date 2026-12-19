import Link from "next/link";
import { templateNames } from "@/modules/wedding-website/schema";
import type { workspaceWebsiteSummary } from "@/modules/wedding-website/service";

type Site = NonNullable<Awaited<ReturnType<typeof workspaceWebsiteSummary>>>;

export function TeamWebsiteOverview({ site }: { site: Site | null }) {
  if (!site)
    return (
      <section className="rounded-2xl border border-home-line bg-white p-8">
        <h2 className="font-home-display text-3xl">Website not created yet</h2>
        <p className="mt-2 text-home-muted">
          The wedding admins can create and publish the wedding website.
        </p>
      </section>
    );

  const cover =
    site.hasPublicCover && site.slug
      ? "/api/public-website-cover/" + site.slug
      : "/website-templates/" + site.template + ".webp";
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(site.weddingDate + "T12:00:00Z"));

  return (
    <section className="space-y-5" aria-label="Wedding website overview">
      <div className="overflow-hidden rounded-2xl border border-home-line bg-white">
        <div className="grid lg:grid-cols-5">
          <div className="border-b border-home-line bg-[#e9e3d8] p-5 lg:col-span-2 lg:border-r lg:border-b-0">
            <div className="overflow-hidden rounded-xl border border-home-line bg-white shadow-sm">
              <div className="flex items-center gap-1.5 border-b border-home-line px-3 py-2">
                {[0, 1, 2].map((n) => (
                  <span key={n} className="size-2 rounded-full bg-home-line" />
                ))}
                <span className="ml-2 truncate text-xs text-home-muted">
                  {site.published && site.slug
                    ? "/w/" + site.slug
                    : "Private draft"}
                </span>
              </div>
              <div
                className="flex aspect-[4/3] flex-col items-center justify-center bg-cover bg-center p-4 text-center text-white"
                style={{
                  backgroundImage: `linear-gradient(#17231c55,#17231c99), url("${cover}")`,
                }}
              >
                <p className="text-[10px] font-semibold tracking-widest uppercase">
                  {date}
                </p>
                <p className="mt-3 font-home-display text-3xl sm:text-4xl">
                  {site.coupleName}
                </p>
                <span className="mt-3 h-px w-12 bg-white/80" />
                <p className="mt-2 text-xs">{site.location}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-home-muted">
              Website preview · {templateNames[site.template]}
            </p>
          </div>
          <div className="flex flex-col items-start justify-center gap-4 p-6 lg:col-span-3 lg:p-8">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${site.published ? "bg-home-green-soft text-home-primary" : "bg-[#f3e8d4] text-[#765321]"}`}
            >
              {site.published ? "Published" : "Draft · Private"}
            </span>
            <h2 className="font-home-display text-3xl sm:text-4xl">
              {site.headline}
            </h2>
            <p className="text-sm leading-6 text-home-muted">
              {site.published
                ? "The live wedding website is available to guests."
                : "The wedding website has not been published yet."}{" "}
              Wedding admins manage changes and publishing.
            </p>
            {site.published && site.slug && (
              <Link
                href={"/w/" + site.slug}
                className="inline-flex min-h-11 items-center rounded-lg bg-home-primary px-4 text-sm font-semibold text-white hover:bg-home-primary-hover"
              >
                View published website →
              </Link>
            )}
          </div>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-home-line bg-white p-5">
          <p className="text-xs font-semibold tracking-widest text-home-muted uppercase">
            Wedding story
          </p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-6">
            {site.story || "No story added yet."}
          </p>
        </section>
        <section className="rounded-xl border border-home-line bg-white p-5">
          <p className="text-xs font-semibold tracking-widest text-home-muted uppercase">
            Celebration details
          </p>
          <dl className="mt-3 space-y-3 text-sm">
            {[
              ["Date", date],
              ["Location", site.location],
              ["Venue", site.venue || "To be announced"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex flex-wrap justify-between gap-2 border-b border-home-line pb-2"
              >
                <dt className="text-home-muted">{label}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  );
}

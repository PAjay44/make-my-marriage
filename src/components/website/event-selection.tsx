"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveWebsite } from "@/app/website-actions";
import type { WebsiteContent } from "@/modules/wedding-website/schema";
import type { WebsiteEvent } from "./website-editor";

export function EventSelection({
  weddingId,
  coupleName,
  site,
  events,
}: {
  weddingId: string;
  coupleName: string;
  site: { draft: WebsiteContent; version: number };
  events: WebsiteEvent[];
}) {
  const [selected, setSelected] = useState(site.draft.publicEventIds);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  const base = "/weddings/" + weddingId + "/website";
  const shown = events.filter(
    (e) => e.visibility === "Public" && selected.includes(e.id),
  );
  function proceed() {
    setError("");
    start(async () => {
      const result = await saveWebsite(weddingId, site.version, {
        ...site.draft,
        publicEventIds: selected,
      });
      if (result) {
        setError(result);
        return;
      }
      router.push(base + "/preview");
    });
  }
  return (
    <main className="mx-auto max-w-[1160px] space-y-6 px-5 py-7 font-home-body text-home-ink lg:px-8">
      <Link
        href={base + "/edit"}
        className="text-sm font-medium text-home-primary"
      >
        ← Back to Editor
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-widest text-home-muted uppercase">
            Event Privacy
          </p>
          <h1 className="font-home-display text-4xl">Choose Public Events</h1>
          <p className="mt-2 text-sm text-home-muted">
            Choose which public ceremonies appear on {coupleName}&apos;s
            website.
          </p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={proceed}
          className="rounded-md bg-home-primary px-5 py-2.5 text-sm text-white disabled:opacity-60"
        >
          Save &amp; Preview
        </button>
      </header>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="space-y-3">
          {events.map((e) => (
            <article
              key={e.id}
              className="rounded-lg border border-home-line bg-home-paper p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-home-display text-2xl">{e.name}</h2>
                <span className="rounded-full border border-home-line px-3 py-1 text-xs">
                  {e.visibility}
                </span>
              </div>
              <p className="mt-1 text-sm text-home-muted">
                {e.date} · {e.start} · {e.venue}
              </p>
              {e.visibility === "Public" ? (
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.includes(e.id)}
                    onChange={(ev) =>
                      setSelected((ids) =>
                        ev.target.checked
                          ? [...ids, e.id]
                          : ids.filter((id) => id !== e.id),
                      )
                    }
                  />
                  Show on website
                </label>
              ) : (
                <p className="mt-3 text-xs text-home-muted">
                  Hidden · Change visibility in Events to include it.
                </p>
              )}
            </article>
          ))}
          {!events.length && (
            <p className="rounded-lg border border-home-line p-4 text-sm">
              No events have been created yet.
            </p>
          )}
        </section>
        <aside className="rounded-xl border border-home-line bg-home-paper p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-home-display text-2xl">
              Public Schedule Preview
            </h2>
            <span className="text-xs text-home-muted">
              {shown.length} public
            </span>
          </div>
          <div className="mt-4 space-y-3">
            {shown.map((e) => (
              <div key={e.id} className="border-t border-home-line pt-3">
                <h3 className="font-semibold">{e.name}</h3>
                <p className="text-sm text-home-muted">
                  {e.date} · {e.start} · {e.venue}
                </p>
              </div>
            ))}
          </div>
          {!shown.length && (
            <p className="mt-3 text-sm text-home-muted">No events selected.</p>
          )}
          <p className="mt-4 text-xs text-home-muted">
            Private events are omitted from the public website.
          </p>
        </aside>
      </div>
    </main>
  );
}

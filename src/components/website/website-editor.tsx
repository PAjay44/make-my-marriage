"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveWebsite } from "@/app/website-actions";
import {
  templateNames,
  type WebsiteContent,
} from "@/modules/wedding-website/schema";
import type { websiteDashboard } from "@/modules/wedding-website/service";
import { SiteView } from "./site-view";

type Event = Awaited<ReturnType<typeof websiteDashboard>>["events"][number];
export type WebsiteEvent = Event;
export function WebsiteEditor({
  weddingId,
  site,
  events,
}: {
  weddingId: string;
  site: { draft: WebsiteContent; version: number };
  events: Event[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState(site.draft);
  const [version, setVersion] = useState(site.version);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  const [mobile, setMobile] = useState(false);
  const base = "/weddings/" + weddingId + "/website";
  function change(patch: Partial<WebsiteContent>) {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    setMessage("");
    setError("");
  }
  function save(destination?: string) {
    setError("");
    setMessage("");
    start(async () => {
      const result = await saveWebsite(weddingId, version, draft);
      if (result) {
        setError(result);
        return;
      }
      setVersion((v) => v + 1);
      setDirty(false);
      setMessage("Draft saved.");
      if (destination) router.push(base + destination);
    });
  }
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const body = new FormData();
      body.set("cover", file);
      const response = await fetch("/api/website-cover/" + weddingId, {
        method: "POST",
        body,
      });
      const result = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !result.id)
        throw new Error(result.error || "Unable to upload cover.");
      change({ coverId: result.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to upload cover.");
    } finally {
      setUploading(false);
    }
  }
  const input =
    "w-full rounded-md border border-home-line bg-white p-2 font-normal";
  const fields: [
    keyof Pick<
      WebsiteContent,
      "coupleName" | "headline" | "weddingDate" | "location"
    >,
    string,
  ][] = [
    ["coupleName", "Couple Names"],
    ["headline", "Hero Headline"],
    ["weddingDate", "Wedding Date"],
    ["location", "Location"],
  ];
  const publicEvents = events
    .filter(
      (e) => e.visibility === "Public" && draft.publicEventIds.includes(e.id),
    )
    .map((e) => ({
      ...e,
      date: e.date,
      start: e.start,
      venue: e.venue,
      city: e.city,
      dress: e.dress,
    }));
  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-5 px-5 py-7 font-home-body text-home-ink lg:px-8">
      <Link
        href={base}
        onClick={(e) => {
          if (dirty && !window.confirm("Discard unsaved changes?"))
            e.preventDefault();
        }}
        className="text-sm font-medium text-home-primary"
      >
        ← Cancel &amp; Back
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-home-display text-4xl">Website Editor</h1>
          <p className="text-sm text-home-muted">
            {templateNames[draft.template]} ·{" "}
            {dirty ? "Unsaved changes" : "Private draft"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={pending || uploading}
            onClick={() => save("/events")}
            className="rounded-md border border-home-line px-4 py-2 text-sm"
          >
            Select Public Events
          </button>
          <button
            disabled={pending || uploading}
            onClick={() => save("/preview")}
            className="rounded-md border border-home-line px-4 py-2 text-sm"
          >
            Preview
          </button>
          <button
            disabled={pending || uploading}
            onClick={() => save()}
            className="rounded-md bg-home-primary px-5 py-2 text-sm text-white disabled:opacity-60"
          >
            Save Draft
          </button>
        </div>
      </header>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-home-primary">
          {message}
        </p>
      )}
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <section className="space-y-5 rounded-xl border border-home-line bg-home-paper p-5">
          <h2 className="font-home-display text-2xl">Edit Sections</h2>
          <fieldset className="space-y-3">
            <legend className="font-semibold">Hero &amp; Couple Details</legend>
            {fields.map(([key, label]) => (
              <label key={key} className="block space-y-1 text-sm font-medium">
                <span>{label}</span>
                <input
                  type={key === "weddingDate" ? "date" : "text"}
                  value={draft[key]}
                  onChange={(e) => change({ [key]: e.target.value })}
                  className={input}
                />
              </label>
            ))}
            <label className="block space-y-1 text-sm font-medium">
              <span>Cover Photograph</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={uploading}
                onChange={(e) => void upload(e.target.files?.[0])}
                className="block w-full text-sm"
              />
            </label>
            <p className="text-xs text-home-muted">
              JPEG, PNG or WebP up to 5 MB. The template image is used until you
              upload a cover.
            </p>
            {draft.coverId && (
              <button
                type="button"
                className="text-sm underline"
                onClick={() => change({ coverId: undefined })}
              >
                Use template image
              </button>
            )}
          </fieldset>
          <fieldset className="space-y-2 border-t border-home-line pt-4">
            <legend className="font-semibold">Our Story</legend>
            <label className="block text-sm">
              Story Heading
              <input
                value={draft.storyTitle ?? ""}
                onChange={(e) => change({ storyTitle: e.target.value })}
                className={input}
                placeholder="How We Met"
              />
            </label>
            <label className="block text-sm">
              <span>Story</span>
              <textarea
                rows={5}
                value={draft.story}
                onChange={(e) => change({ story: e.target.value })}
                className={input}
              />
            </label>
          </fieldset>
          <fieldset className="space-y-2 border-t border-home-line pt-4">
            <legend className="font-semibold">Public Event Schedule</legend>
            <p className="text-sm text-home-muted">
              {publicEvents.length} events selected for the website.
            </p>
            <button
              type="button"
              disabled={pending || uploading}
              onClick={() => save("/events")}
              className="rounded-md border border-home-line px-3 py-2 text-sm"
            >
              Select Public Events →
            </button>
          </fieldset>
          <fieldset className="space-y-3 border-t border-home-line pt-4">
            <legend className="font-semibold">Venue &amp; Dress Code</legend>
            <label className="block text-sm">
              Venue Details
              <textarea
                rows={3}
                value={draft.venue}
                onChange={(e) => change({ venue: e.target.value })}
                className={input}
              />
            </label>
            <label className="block text-sm">
              Dress Code
              <input
                value={draft.dressCode}
                onChange={(e) => change({ dressCode: e.target.value })}
                className={input}
              />
            </label>
            <label className="block text-sm">
              Welcome Message (Optional)
              <textarea
                rows={3}
                value={draft.welcomeMessage}
                onChange={(e) => change({ welcomeMessage: e.target.value })}
                className={input}
              />
            </label>
          </fieldset>
        </section>
        <section className="overflow-hidden rounded-xl border border-home-line bg-home-paper">
          <div className="flex items-center justify-between gap-2 border-b border-home-line p-3">
            <h2 className="text-sm font-semibold">
              Live Preview · {templateNames[draft.template]}
            </h2>
            <button
              type="button"
              onClick={() => setMobile(!mobile)}
              className="rounded border border-home-line px-3 py-1 text-xs"
            >
              {mobile ? "Desktop" : "Mobile"}
            </button>
          </div>
          <div className={mobile ? "mx-auto max-w-[320px]" : ""}>
            <SiteView
              content={draft}
              events={publicEvents}
              preview
              coverUrl={
                draft.coverId
                  ? "/api/website-cover/" + weddingId + "/" + draft.coverId
                  : undefined
              }
            />
          </div>
        </section>
      </div>
    </main>
  );
}

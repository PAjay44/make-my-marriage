"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { checkWebsiteSlug, publishWeddingSite } from "@/app/website-actions";

export function PublishScreen({
  weddingId,
  coupleName,
  site,
  eventCount,
}: {
  weddingId: string;
  coupleName: string;
  site: { slug?: string; version: number; published: boolean };
  eventCount: number;
}) {
  const suggested = coupleName
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60)
    .replace(/-$/g, "");
  const [slug, setSlug] = useState(
    site.slug ||
      (suggested.length >= 3 ? suggested : "wedding-" + weddingId.slice(0, 8)),
  );
  const [checked, setChecked] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirm, setConfirm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (confirm && !dialog.current?.open) dialog.current?.showModal();
    if (!confirm && dialog.current?.open) dialog.current.close();
  }, [confirm]);
  const [pending, start] = useTransition();
  const router = useRouter();
  const base = "/weddings/" + weddingId + "/website";
  function check() {
    setError("");
    setFeedback("");
    const value = slug.trim().toLowerCase();
    start(async () => {
      const result = await checkWebsiteSlug(weddingId, value);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (!result.available) {
        setError("That address is already taken. Choose another.");
        return;
      }
      setChecked(value);
      setFeedback("Address is available.");
    });
  }
  function publish() {
    setError("");
    start(async () => {
      const result = await publishWeddingSite(weddingId, site.version, slug);
      setConfirm(false);
      if (result.error || !result.slug) {
        setError(result.error || "Unable to publish.");
        setChecked("");
        return;
      }
      setSuccess(result.slug);
      router.refresh();
    });
  }
  return (
    <main className="mx-auto max-w-[960px] space-y-6 px-5 py-7 font-home-body text-home-ink lg:px-8">
      <Link href={base} className="text-sm font-medium text-home-primary">
        ← Back to Dashboard
      </Link>
      {success ? (
        <section className="space-y-4 rounded-xl border border-home-line bg-home-paper p-6">
          <p className="text-xs font-semibold tracking-widest text-home-primary uppercase">
            Published
          </p>
          <h1 className="font-home-display text-4xl">Your Website is Live</h1>
          <p className="text-sm text-home-muted">
            {coupleName}&apos;s website is ready to share.
          </p>
          <p className="break-all rounded-md bg-home-surface p-3 text-sm">
            /w/{success}
          </p>
          <div className="flex flex-wrap gap-3">
            <CopyWebsiteLink slug={success} />
            <Link
              href={"/w/" + success}
              target="_blank"
              className="rounded-md border border-home-line px-4 py-2 text-sm"
            >
              Open Website ↗
            </Link>
            <Link
              href={base}
              className="rounded-md bg-home-primary px-4 py-2 text-sm text-white"
            >
              Back to Dashboard
            </Link>
          </div>
        </section>
      ) : (
        <>
          <header>
            <p className="text-xs font-semibold tracking-widest text-home-muted uppercase">
              Website URL &amp; Privacy
            </p>
            <h1 className="mt-1 font-home-display text-4xl">
              Publish Wedding Website
            </h1>
            <p className="mt-2 text-sm text-home-muted">
              Choose a memorable address for {coupleName}&apos;s website.
            </p>
          </header>
          <section className="space-y-4 rounded-xl border border-home-line bg-home-paper p-6">
            <label className="block space-y-2 text-sm font-semibold">
              Public Website Address
              <div className="flex flex-wrap gap-2">
                <span className="rounded-md bg-home-surface px-3 py-2">
                  /w/
                </span>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setChecked("");
                    setFeedback("");
                    setError("");
                  }}
                  className="min-w-32 flex-1 rounded-md border border-home-line bg-white px-3 py-2 font-normal"
                />
                <button
                  type="button"
                  disabled={pending}
                  onClick={check}
                  className="rounded-md border border-home-line px-3 py-2 font-medium"
                >
                  Check availability
                </button>
              </div>
            </label>
            {feedback && (
              <p role="status" className="text-sm text-home-primary">
                {feedback}
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="rounded-lg bg-home-surface p-4 text-sm">
              <p className="font-semibold">Public URL Preview</p>
              <p className="mt-1 break-all text-home-muted">/w/{slug}</p>
            </div>
            <p className="text-sm text-home-muted">
              {eventCount} public events selected.
            </p>
            <div className="rounded-lg border border-home-line p-4">
              <p className="text-sm font-semibold">Search engine privacy</p>
              <p className="mt-1 text-sm text-home-muted">
                Search engine indexing is disabled. Anyone with the link can
                view the published website.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-3">
              <Link
                href={base + "/preview"}
                className="rounded-md border border-home-line px-4 py-2 text-sm"
              >
                Back to Preview
              </Link>
              <button
                type="button"
                disabled={
                  pending || checked !== slug.trim().toLowerCase() || !checked
                }
                onClick={() => setConfirm(true)}
                className="rounded-md bg-home-primary px-5 py-2 text-sm text-white disabled:opacity-50"
              >
                Publish Website
              </button>
            </div>
          </section>
          <dialog
            ref={dialog}
            onCancel={() => setConfirm(false)}
            className="m-auto w-[min(90vw,440px)] rounded-xl border border-home-line bg-home-paper p-6 text-home-ink shadow-xl backdrop:bg-black/50"
          >
            <h2 className="font-home-display text-3xl">
              Publish wedding website?
            </h2>
            <p className="my-3 text-sm text-home-muted">
              Anyone with /w/{slug} can view this website and its {eventCount}{" "}
              selected public events.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirm(false)}
                className="rounded-md border border-home-line px-4 py-2 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={publish}
                className="rounded-md bg-home-primary px-4 py-2 text-sm text-white"
              >
                Confirm &amp; Publish
              </button>
            </div>
          </dialog>
        </>
      )}
    </main>
  );
}
export function CopyWebsiteLink({ slug }: { slug: string }) {
  const [status, setStatus] = useState("");
  return (
    <div>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(
              window.location.origin + "/w/" + slug,
            );
            setStatus("Copied.");
          } catch {
            setStatus("Copy failed. Select the address shown on the page.");
          }
        }}
        className="rounded-md border border-home-line px-4 py-2 text-sm"
      >
        Copy Link
      </button>
      <span role="status" className="ml-2 text-xs">
        {status}
      </span>
    </div>
  );
}

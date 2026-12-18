"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { unpublishWeddingSite } from "@/app/website-actions";
import { CopyWebsiteLink } from "./publish-screen";

export function PublishedActions({
  weddingId,
  slug,
  version,
}: {
  weddingId: string;
  slug: string;
  version: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  function unpublish() {
    start(async () => {
      const result = await unpublishWeddingSite(weddingId, version);
      if (result) {
        setError(result);
        return;
      }
      dialog.current?.close();
      router.refresh();
    });
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <CopyWebsiteLink slug={slug} />
        <Link
          href={"/w/" + slug}
          target="_blank"
          className="rounded-md border border-home-line px-4 py-2 text-sm"
        >
          Open Live ↗
        </Link>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="rounded-md border border-home-line px-4 py-2 text-sm"
        >
          Unpublish Website
        </button>
      </div>
      <dialog
        ref={dialog}
        className="m-auto w-[min(90vw,440px)] rounded-xl border border-home-line bg-home-paper p-6 text-home-ink backdrop:bg-black/50"
      >
        <h2 className="font-home-display text-3xl">Unpublish website?</h2>
        <p className="my-3 text-sm text-home-muted">
          The public link will stop working. Your draft will be kept.
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="rounded-md border border-home-line px-4 py-2 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={unpublish}
            className="rounded-md bg-home-primary px-4 py-2 text-sm text-white"
          >
            Confirm Unpublish
          </button>
        </div>
      </dialog>
    </div>
  );
}

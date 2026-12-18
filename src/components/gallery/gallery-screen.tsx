"use client";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { saveAlbum } from "@/app/gallery-actions";
import { Icon } from "@/components/homepage/icons";
import type { galleryBoard } from "@/modules/gallery/service";

type Board = Awaited<ReturnType<typeof galleryBoard>>;
const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-home-primary px-4 text-sm font-semibold text-white hover:bg-home-primary-hover disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-home-line bg-white px-4 text-sm font-semibold text-home-primary";
function AlbumArt() {
  return (
    <div
      className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-[#e3e9df]"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 320 180"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 size-full"
      >
        <circle cx="252" cy="26" r="45" fill="#f5edda" />
        <path d="M-20 145 Q70 40 160 112 T350 48 V190 H-20Z" fill="#cbd7c9" />
        <path d="M-20 172 Q70 68 170 132 T350 78 V190 H-20Z" fill="#b9c9ba" />
      </svg>
      <span className="relative rounded-full border border-home-primary/25 bg-home-paper/80 p-3 text-home-primary">
        <Icon name="photos" className="size-6" />
      </span>
    </div>
  );
}
export function GalleryScreen({
  weddingId,
  board,
}: {
  weddingId: string;
  board: Board;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function open() {
    setError("");
    dialog.current?.showModal();
  }
  function submit(data: FormData) {
    start(async () => {
      const result = await saveAlbum(weddingId, data);
      if (result) setError(result);
      else {
        dialog.current?.close();
        router.refresh();
      }
    });
  }
  const available = board.events.filter(
    (e) => !board.albums.some((a) => a.eventId === e.id),
  );
  const count = board.albums.reduce((sum, album) => sum + album.count, 0);
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-5 py-8 text-home-ink md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="home-eyebrow">Celebration archive</p>
          <h1 className="home-heading mt-2">Wedding Photos</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-home-muted">
            Organize photographs from your wedding events in one private
            collection.
          </p>
        </div>
        <button type="button" className={primary} onClick={open}>
          Create album
        </button>
      </header>
      <section aria-label="Gallery summary" className="grid grid-cols-2 gap-3">
        {[
          ["Event albums", board.albums.length],
          ["Photographs", count],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-home-line bg-home-paper p-4"
          >
            <p className="text-sm text-home-muted">{label}</p>
            <p className="mt-1 font-home-display text-3xl text-home-primary">
              {value}
            </p>
          </div>
        ))}
      </section>
      <section className="space-y-4" aria-labelledby="albums-title">
        <h2 id="albums-title" className="font-home-display text-3xl">
          Event Albums
        </h2>
        {board.albums.length ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {board.albums.map((album) => (
              <Link
                key={album.id}
                href={"/weddings/" + weddingId + "/photos/" + album.id}
                className="overflow-hidden rounded-xl border border-home-line bg-home-paper transition-shadow hover:shadow-md focus-visible:outline-2 focus-visible:outline-home-primary"
              >
                {album.coverId ? (
                  <div className="relative aspect-[16/9] bg-home-line">
                    <Image
                      unoptimized
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                      src={
                        "/api/gallery-photo/" +
                        album.coverId +
                        "?wedding=" +
                        weddingId +
                        "&event=" +
                        album.eventId +
                        "&size=thumb"
                      }
                      alt={album.name + " cover"}
                    />
                  </div>
                ) : (
                  <AlbumArt />
                )}
                <div className="space-y-1 p-4">
                  <h3 className="font-home-display text-2xl">{album.name}</h3>
                  <p className="text-sm text-home-muted">
                    {album.date} · {album.count} photos
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-home-line bg-home-paper px-6 py-14 text-center">
            <Icon name="photos" className="mx-auto size-8 text-home-primary" />
            <h3 className="mt-3 font-home-display text-3xl">
              No wedding albums yet
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-home-muted">
              Create an album linked to an event to organize your celebration
              photos.
            </p>
            <button type="button" className={primary + " mt-5"} onClick={open}>
              Create album
            </button>
          </div>
        )}
      </section>
      <dialog
        ref={dialog}
        className="m-auto w-[min(92vw,440px)] rounded-xl border border-home-line bg-home-paper p-6 text-home-ink backdrop:bg-black/40"
      >
        <form action={submit} className="space-y-5">
          <h2 className="font-home-display text-3xl">Create Event Album</h2>
          <p className="text-sm text-home-muted">
            Choose an event to create its private album.
          </p>
          <label className="block text-sm font-medium">
            Linked event
            <select
              name="eventId"
              required
              defaultValue=""
              disabled={!available.length}
              className="mt-2 min-h-11 w-full rounded-lg border border-home-line bg-white px-3"
            >
              <option value="">Select an event</option>
              {available.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name} · {event.date}
                </option>
              ))}
            </select>
          </label>
          {!available.length && (
            <p className="text-sm text-home-muted">
              Add an event first, or all your events already have albums.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={secondary}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pending || !available.length}
              className={primary}
            >
              {pending ? "Creating…" : "Create album"}
            </button>
          </div>
        </form>
      </dialog>
    </main>
  );
}

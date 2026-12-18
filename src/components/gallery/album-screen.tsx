"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { beginPhoto, completePhoto } from "@/app/gallery-actions";
import {
  beginGuestPhoto,
  completeGuestPhoto,
} from "@/app/guest-gallery-actions";
import { BrandMark, Icon } from "@/components/homepage/icons";

type Item = { id: string; filename: string };
type Queued = {
  key: string;
  file: File;
  preview: string;
  progress: number;
  state: "ready" | "uploading" | "done" | "failed";
  error?: string;
};
const primary =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-home-primary px-4 text-sm font-semibold text-white hover:bg-home-primary-hover disabled:opacity-50";
const secondary =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-home-line bg-white px-4 text-sm font-semibold text-home-primary";
function buildPhotoUrl(
  wedding: string,
  event: string,
  photo: string,
  thumb = false,
  token?: string,
) {
  return (
    "/api/gallery-photo/" +
    photo +
    "?wedding=" +
    encodeURIComponent(wedding) +
    "&event=" +
    encodeURIComponent(event) +
    (thumb ? "&size=thumb" : "") +
    (token ? "&guest=" + encodeURIComponent(token) : "")
  );
}
function putFile(url: string, file: File, progress: (n: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progress(Math.round((e.loaded * 100) / e.total));
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error("Upload failed. Please retry."));
    xhr.onerror = () =>
      reject(new Error("Upload failed. Check your connection."));
    xhr.onabort = xhr.onerror;
    xhr.timeout = 120000;
    xhr.ontimeout = xhr.onerror;
    xhr.send(file);
  });
}
export function AlbumScreen({
  weddingId,
  album,
  guestToken,
  backHref,
}: {
  weddingId: string;
  album: {
    id: string;
    name: string;
    date?: string;
    venue?: string;
    city?: string;
    photos: Item[];
  };
  guestToken?: string;
  backHref?: string;
}) {
  const photoUrl = (w: string, event: string, photo: string, thumb = false) =>
    buildPhotoUrl(w, event, photo, thumb, guestToken);
  const router = useRouter();
  const uploadDialog = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [queue, setQueue] = useState<Queued[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const urls = previews.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  useEffect(() => {
    if (selected !== null && !viewer.current?.open) viewer.current?.showModal();
  }, [selected]);
  function add(files: FileList | File[]) {
    const valid = Array.from(files).filter(
      (f) =>
        ["image/jpeg", "image/png", "image/webp"].includes(f.type) &&
        f.size > 0 &&
        f.size <= 25 * 1024 * 1024,
    );
    setError(
      valid.length !== files.length
        ? "Use JPEG, PNG or WebP files up to 25 MB each."
        : "",
    );
    const items = valid.slice(0, 20).map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return {
        key: crypto.randomUUID(),
        file,
        preview,
        progress: 0,
        state: "ready" as const,
      };
    });
    if (valid.length > 20) setError("Select up to 20 photos at a time.");
    setQueue((old) => [...old, ...items]);
    if (input.current) input.current.value = "";
  }
  function update(key: string, patch: Partial<Queued>) {
    setQueue((old) =>
      old.map((item) => (item.key === key ? { ...item, ...patch } : item)),
    );
  }
  function remove(item: Queued) {
    URL.revokeObjectURL(item.preview);
    previews.current.delete(item.preview);
    setQueue((old) => old.filter((x) => x.key !== item.key));
  }
  async function upload() {
    setBusy(true);
    setError("");
    for (const item of queue.filter(
      (q) => q.state === "ready" || q.state === "failed",
    )) {
      update(item.key, { state: "uploading", progress: 0, error: undefined });
      try {
        const file = {
          filename: item.file.name,
          contentType: item.file.type,
          size: item.file.size,
        };
        const result = guestToken
          ? await beginGuestPhoto(guestToken, file)
          : await beginPhoto(weddingId, album.id, file);
        if (!result.url || !result.id)
          throw new Error(result.error || "Unable to prepare upload.");
        await putFile(result.url, item.file, (n) =>
          update(item.key, { progress: n }),
        );
        const failure = guestToken
          ? await completeGuestPhoto(guestToken, result.id)
          : await completePhoto(weddingId, album.id, result.id);
        if (failure) throw new Error(failure);
        update(item.key, { state: "done", progress: 100 });
      } catch (e) {
        update(item.key, {
          state: "failed",
          error: e instanceof Error ? e.message : "Upload failed.",
        });
      }
    }
    setBusy(false);
    router.refresh();
  }
  function closeUpload() {
    if (busy) return;
    queue.forEach((item) => {
      URL.revokeObjectURL(item.preview);
      previews.current.delete(item.preview);
    });
    setQueue([]);
    setError("");
    uploadDialog.current?.close();
  }
  function move(delta: number) {
    setSelected((i) =>
      i === null
        ? null
        : (i + delta + album.photos.length) % album.photos.length,
    );
  }
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-8 text-home-ink md:px-8">
      {guestToken && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-home-line pb-4">
          <span className="flex items-center gap-2 font-home-display text-2xl text-home-primary">
            <BrandMark className="size-7" /> Make My Marriage
          </span>
          <span className="rounded-full border border-home-line bg-home-paper px-3 py-1 text-xs text-home-muted">
            Private guest album
          </span>
        </div>
      )}
      {!guestToken && (
        <Link
          className="text-sm font-medium text-home-primary underline underline-offset-4"
          href={backHref ?? "/weddings/" + weddingId + "/photos"}
        >
          ← All albums
        </Link>
      )}
      <header className="overflow-hidden rounded-xl border border-home-line bg-home-paper md:flex">
        <div className="flex flex-1 flex-col items-start justify-center gap-4 p-6 md:p-10">
          <div>
            <p className="home-eyebrow">Event album</p>
            <h1 className="home-heading mt-2">{album.name}</h1>
            <p className="mt-2 text-sm text-home-muted">
              {album.photos.length}{" "}
              {album.photos.length === 1 ? "photograph" : "photographs"}
            </p>
            {(album.date || album.venue) && (
              <p className="mt-2 text-sm text-home-muted">
                {[album.date, album.venue, album.city]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
          <button
            className={primary}
            onClick={() => uploadDialog.current?.showModal()}
          >
            Upload photos
          </button>
        </div>
        {album.photos[0] && (
          <div className="relative aspect-[16/9] bg-home-line md:aspect-auto md:min-h-60 md:w-1/2">
            <Image
              unoptimized
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
              src={photoUrl(weddingId, album.id, album.photos[0].id, true)}
              alt=""
            />
          </div>
        )}
      </header>
      {album.photos.length ? (
        <section
          aria-label="Album photographs"
          className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
        >
          {album.photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelected(i)}
              className="relative aspect-[4/3] overflow-hidden rounded-lg bg-home-line"
              aria-label={"Open " + photo.filename}
            >
              <Image
                unoptimized
                fill
                sizes="(max-width: 768px) 50vw, 25vw"
                className="object-cover"
                src={photoUrl(weddingId, album.id, photo.id, true)}
                alt={photo.filename}
              />
            </button>
          ))}
        </section>
      ) : (
        <div className="rounded-xl border border-dashed border-home-line bg-home-paper px-6 py-14 text-center">
          <Icon name="photos" className="mx-auto size-8 text-home-primary" />
          <p className="mt-3 font-home-display text-3xl">
            No photos in this album yet
          </p>
          <p className="mt-2 text-sm text-home-muted">
            Add photographs from this event to start the collection.
          </p>
          <button
            className={primary + " mt-5"}
            onClick={() => uploadDialog.current?.showModal()}
          >
            Upload photos
          </button>
        </div>
      )}
      <dialog
        ref={uploadDialog}
        onCancel={(e) => {
          e.preventDefault();
          closeUpload();
        }}
        className="m-auto max-h-[90vh] w-[min(94vw,560px)] overflow-auto rounded-xl border border-home-line bg-home-paper p-6 text-home-ink backdrop:bg-black/40"
      >
        <div className="space-y-4">
          <h2 className="font-home-display text-3xl">Upload Photos</h2>
          <p className="text-sm text-home-muted">
            Add photos to {album.name}. JPEG, PNG or WebP, up to 25 MB each.
          </p>
          <div
            className="rounded-xl border border-dashed border-home-primary/40 bg-home-surface p-6 text-center"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!busy) add(e.dataTransfer.files);
            }}
          >
            <p className="mb-3 text-sm">Drag and drop photos here</p>
            <button
              type="button"
              disabled={busy}
              className={secondary}
              onClick={() => input.current?.click()}
            >
              Browse files
            </button>
            <input
              ref={input}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                if (e.target.files) add(e.target.files);
              }}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-red-800">
              {error}
            </p>
          )}
          <ul className="space-y-2">
            {queue.map((item) => (
              <li
                key={item.key}
                className="flex items-center gap-3 rounded-lg border border-home-line p-2"
              >
                {/* Local previews are object URLs and never leave the browser before upload. */}
                <Image
                  unoptimized
                  width={48}
                  height={48}
                  src={item.preview}
                  alt=""
                  className="size-12 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{item.file.name}</p>
                  <p className="text-xs text-home-muted">
                    {item.state === "uploading"
                      ? item.progress + "%"
                      : item.state}
                  </p>
                  {item.error && (
                    <p className="text-xs text-red-800">{item.error}</p>
                  )}
                </div>
                {!busy && (
                  <button
                    type="button"
                    className="text-sm underline"
                    onClick={() => remove(item)}
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
          <div className="flex justify-end gap-2">
            <button className={secondary} disabled={busy} onClick={closeUpload}>
              Close
            </button>
            <button
              className={primary}
              disabled={
                busy ||
                !queue.some((q) => q.state === "ready" || q.state === "failed")
              }
              onClick={upload}
            >
              {busy ? "Uploading…" : "Upload / retry"}
            </button>
          </div>
        </div>
      </dialog>
      <dialog
        ref={viewer}
        onClose={() => setSelected(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") move(-1);
          if (e.key === "ArrowRight") move(1);
        }}
        className="m-auto max-h-[95vh] w-[min(96vw,1100px)] rounded-xl bg-[#202420] p-4 text-white backdrop:bg-black/80"
      >
        {selected !== null && album.photos[selected] && (
          <div className="space-y-3">
            <div className="flex justify-between">
              <span>
                {selected + 1} / {album.photos.length}
              </span>
              <button onClick={() => viewer.current?.close()}>Close</button>
            </div>
            <div className="relative h-[65vh]">
              <Image
                unoptimized
                fill
                sizes="90vw"
                className="object-contain"
                src={photoUrl(weddingId, album.id, album.photos[selected].id)}
                alt={album.photos[selected].filename}
              />
            </div>
            <div className="flex justify-between">
              <button onClick={() => move(-1)}>Previous</button>
              <button onClick={() => move(1)}>Next</button>
            </div>
          </div>
        )}
      </dialog>
    </main>
  );
}

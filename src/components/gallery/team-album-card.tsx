import Link from "next/link";
import { AlbumCover } from "./album-cover";

export function TeamAlbumCard({
  weddingId,
  album,
}: {
  weddingId: string;
  album: {
    id: string;
    name: string;
    date: string;
    count: number;
    coverId?: string;
  };
}) {
  return (
    <Link
      href={"/event-photos/" + album.id}
      className="overflow-hidden rounded-xl border border-home-line bg-white transition-shadow hover:shadow-md"
    >
      <AlbumCover
        weddingId={weddingId}
        eventId={album.id}
        coverId={album.coverId}
      />
      <div className="space-y-1 p-4">
        <h2 className="font-home-display text-2xl">{album.name}</h2>
        <p className="text-sm text-home-muted">
          {album.date} · {album.count} {album.count === 1 ? "photo" : "photos"}
        </p>
        <p className="pt-2 text-sm font-semibold text-home-primary">
          Open album & upload
        </p>
      </div>
    </Link>
  );
}

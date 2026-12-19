"use client";

import Image from "next/image";
import { useState } from "react";
import { Icon } from "@/components/homepage/icons";

export function AlbumCover({
  weddingId,
  eventId,
  coverId,
}: {
  weddingId: string;
  eventId: string;
  coverId?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-home-green-soft">
      {coverId && !failed ? (
        <Image
          unoptimized
          fill
          sizes="(max-width: 640px) 100vw, 33vw"
          className="object-cover"
          src={
            "/api/gallery-photo/" +
            coverId +
            "?wedding=" +
            weddingId +
            "&event=" +
            eventId +
            "&size=thumb"
          }
          alt="Event album cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex flex-col items-center gap-2 text-sm text-home-muted">
          <Icon name="photos" className="size-7 text-home-primary" />
          {failed ? "Preview unavailable" : "No photos yet"}
        </div>
      )}
    </div>
  );
}

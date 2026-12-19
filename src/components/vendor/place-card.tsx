"use client";
import { useState } from "react";
import Image from "next/image";
import type { Place } from "@/modules/vendor/places";
import { primary, secondary } from "@/components/events/styles";

function safeLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}
function CategoryArt({ category }: { category: string }) {
  const camera = category === "Photography";
  const food = category === "Catering";
  const music = category === "Music";
  return (
    <div
      className="relative flex h-40 items-center justify-center overflow-hidden bg-[#e5e9df]"
      aria-label="Category illustration"
    >
      <svg
        viewBox="0 0 320 160"
        className="absolute inset-0 h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M-20 146 Q70 40 160 112 T350 48 V180 H-20Z" fill="#cbd7c9" />
        <path d="M-20 172 Q70 68 170 132 T350 78 V180 H-20Z" fill="#b9c9ba" />
        <circle cx="255" cy="22" r="54" fill="#f5edda" />
        <g fill="none" stroke="#879b87" strokeWidth="1" opacity=".6">
          <circle cx="255" cy="22" r="63" />
          <circle cx="255" cy="22" r="72" />
          <circle cx="255" cy="22" r="81" />
        </g>
        <g
          transform="translate(120 36)"
          fill="none"
          stroke="#34493e"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {camera ? (
            <>
              <rect x="4" y="18" width="72" height="48" rx="8" fill="#f7f4ee" />
              <path d="M20 18l6-9h23l6 9" />
              <circle cx="40" cy="42" r="15" />
              <circle cx="40" cy="42" r="8" />
              <path d="M62 27h5" />
            </>
          ) : food ? (
            <>
              <path d="M5 51h70M12 50a28 28 0 0 1 56 0Z" fill="#f7f4ee" />
              <path d="M35 20h10M40 20v-5M16 61h48" />
            </>
          ) : music ? (
            <>
              <path d="M29 55V22l36-9v34M29 29l36-9" />
              <ellipse cx="21" cy="57" rx="9" ry="6" fill="#f7f4ee" />
              <ellipse cx="57" cy="49" rx="9" ry="6" fill="#f7f4ee" />
            </>
          ) : (
            <>
              <path d="M8 65V33L40 10l32 23v32Z" fill="#f7f4ee" />
              <path d="M24 65V38h32v27M34 38v27m12-27v27" />
            </>
          )}
        </g>
      </svg>
      <span className="absolute bottom-2 left-3 rounded-full bg-home-paper/90 px-2.5 py-1 text-[11px] font-medium text-home-primary">
        Photo unavailable
      </span>
    </div>
  );
}
export function PlaceCard({
  place,
  category,
  add,
}: {
  place: Place;
  category: string;
  add: () => void;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-home-line bg-white shadow-sm transition-shadow hover:shadow-md">
      {place.photo && !failed ? (
        <div>
          <div className="relative h-40">
            <Image
              src={place.photo.src}
              alt={place.displayName?.text ?? "Vendor photo"}
              fill
              unoptimized
              className="object-cover"
              onError={() => setFailed(true)}
            />
          </div>
          {place.photo.authors.length > 0 && (
            <div className="px-3 pt-2 text-xs text-home-muted">
              Photo by{" "}
              {place.photo.authors.map((a, i) => (
                <span key={i}>
                  {i ? ", " : ""}
                  {safeLink(a.uri) ? (
                    <a
                      className="underline"
                      href={safeLink(a.uri)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {a.displayName || "Contributor"}
                    </a>
                  ) : (
                    a.displayName || "Contributor"
                  )}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <CategoryArt category={category} />
      )}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-home-surface px-2.5 py-1 text-xs text-home-muted">
            {category}
          </span>
          <span className="text-sm font-medium">
            {place.rating ? "★ " + place.rating.toFixed(1) : "New listing"}
          </span>
        </div>
        <h2 className="font-home-display text-2xl leading-tight">
          {place.displayName?.text ?? "Wedding vendor"}
        </h2>
        <p className="flex-1 text-sm text-home-muted">
          {place.formattedAddress ?? "Address unavailable"}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-home-line pt-3">
          {safeLink(place.googleMapsUri) && (
            <a
              className={secondary}
              href={safeLink(place.googleMapsUri)}
              target="_blank"
              rel="noreferrer"
            >
              {place.photo && !failed ? "View on Maps" : "See photos on Maps"}
            </a>
          )}
          <button className={primary} onClick={add}>
            Add Vendor
          </button>
        </div>
      </div>
    </article>
  );
}

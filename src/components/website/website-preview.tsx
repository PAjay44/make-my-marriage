"use client";
import { useState } from "react";
import Link from "next/link";
import type { WebsiteContent } from "@/modules/wedding-website/schema";
import type { PublicEvent } from "@/modules/wedding-website/publishing";
import { SiteView } from "./site-view";
export function WebsitePreview({
  weddingId,
  content,
  events,
  published,
}: {
  weddingId: string;
  content: WebsiteContent;
  events: PublicEvent[];
  published: boolean;
}) {
  const [mobile, setMobile] = useState(false);
  const base = "/weddings/" + weddingId + "/website";
  return (
    <main className="space-y-4 px-4 py-5 font-home-body text-home-ink lg:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Link href={base + "/edit"} className="text-sm text-home-primary">
          ← Back to Editor
        </Link>
        <span className="text-xs text-home-muted">
          Private Preview ·{" "}
          {published ? "Published site unchanged" : "Not yet published"}
        </span>
        <div className="flex items-center gap-2">
          {[false, true].map((m) => (
            <button
              key={String(m)}
              type="button"
              aria-pressed={mobile === m}
              onClick={() => setMobile(m)}
              className={
                "rounded-md border border-home-line px-3 py-2 text-sm " +
                (mobile === m ? "bg-home-primary text-white" : "")
              }
            >
              {m ? "Mobile" : "Desktop"}
            </button>
          ))}
          <Link
            href={base + "/publish"}
            className="rounded-md bg-home-primary px-4 py-2 text-sm text-white"
          >
            Publish Website
          </Link>
        </div>
      </header>
      <div
        className={
          "mx-auto overflow-hidden rounded-xl border border-home-line " +
          (mobile ? "max-w-[390px]" : "max-w-[1200px]")
        }
      >
        <SiteView
          content={content}
          events={events}
          preview
          coverUrl={
            content.coverId
              ? "/api/website-cover/" + weddingId + "/" + content.coverId
              : undefined
          }
        />
      </div>
    </main>
  );
}

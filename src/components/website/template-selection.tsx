"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { chooseWebsiteTemplate } from "@/app/website-actions";
import {
  templateNames,
  websiteTemplates,
  type WebsiteTemplate,
} from "@/modules/wedding-website/schema";

const descriptions: Record<WebsiteTemplate, string> = {
  "editorial-ivory":
    "Full-bleed photography, elegant serif titles and a spacious story layout.",
  "classic-heritage":
    "A formal invitation style with centered titles and a structured ceremony timeline.",
  "modern-minimal":
    "A contemporary gallery layout with clean lines and generous negative space.",
};
export function TemplateSelection({
  weddingId,
  coupleName,
  current,
}: {
  weddingId: string;
  coupleName: string;
  current?: WebsiteTemplate;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<WebsiteTemplate>("editorial-ivory");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const base = "/weddings/" + weddingId + "/website";
  function select(template: WebsiteTemplate) {
    setError("");
    start(async () => {
      const result = await chooseWebsiteTemplate(weddingId, template);
      if (result) {
        setError(result);
        return;
      }
      dialog.current?.close();
      router.push(base + "/edit");
      router.refresh();
    });
  }
  return (
    <main className="mx-auto w-full max-w-[1160px] space-y-6 px-5 py-7 font-home-body text-home-ink lg:px-8">
      <Link href={base} className="text-sm font-medium text-home-primary">
        ← Back to Dashboard
      </Link>
      <header>
        <p className="text-xs font-semibold tracking-[.14em] text-home-muted uppercase">
          Editorial templates
        </p>
        <h1 className="mt-1 font-home-display text-4xl">
          Choose Website Template
        </h1>
        <p className="mt-2 text-sm text-home-muted">
          Select a design for {coupleName}. You can switch templates without
          losing your text.
        </p>
      </header>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="grid gap-5 xl:grid-cols-3 md:grid-cols-2">
        {websiteTemplates.map((template) => (
          <article
            key={template}
            className="overflow-hidden rounded-xl border border-home-line bg-home-paper"
          >
            {/* Template artwork is supplied by the design reference. */}
            <div className="relative aspect-[4/3] bg-home-surface">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={"/website-templates/" + template + ".webp"}
                alt=""
                className="size-full object-cover"
              />
              {current === template && (
                <span className="absolute top-3 left-3 rounded-full bg-home-primary px-3 py-1 text-xs text-white">
                  Selected
                </span>
              )}
            </div>
            <div className="space-y-3 p-5">
              <h2 className="font-home-display text-2xl">
                {templateNames[template]}
              </h2>
              <p className="min-h-12 text-sm leading-5 text-home-muted">
                {descriptions[template]}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="rounded-md border border-home-line px-3 py-2 text-sm"
                  onClick={() => {
                    setPreview(template);
                    dialog.current?.showModal();
                  }}
                >
                  Preview Template
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className="rounded-md bg-home-primary px-3 py-2 text-sm text-white disabled:opacity-60"
                  onClick={() => select(template)}
                >
                  Use Template
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="m-auto w-[min(90vw,640px)] rounded-xl border border-home-line bg-home-paper p-5 text-home-ink backdrop:bg-black/50"
      >
        <div className="space-y-3">
          <h2 className="font-home-display text-3xl">
            {templateNames[preview]} Preview
          </h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={"/website-templates/" + preview + ".webp"}
            alt=""
            className="max-h-[50vh] w-full rounded-lg object-cover"
          />
          <p className="text-sm text-home-muted">{descriptions[preview]}</p>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              className="rounded-md border border-home-line px-4 py-2"
            >
              Close
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => select(preview)}
              className="rounded-md bg-home-primary px-4 py-2 text-white"
            >
              Use This Template
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}

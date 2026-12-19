"use client";
import { useState } from "react";

export function InvitationAccess() {
  const [kind, setKind] = useState<"rsvp" | "guest-photos" | null>(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  function open(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      const url = new URL(link);
      const match = url.pathname.match(
        /^\/(rsvp|guest-photos)\/([a-f0-9-]{36}\.[a-f0-9]{64})$/,
      );
      if (url.origin !== window.location.origin || !match || match[1] !== kind)
        throw new Error();
      // Personal invitation tokens should not enter the Next.js router cache.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/" + match[1] + "/" + match[2]);
    } catch {
      setError("Paste the complete personal link from your invitation email.");
    }
  }
  function choose(value: "rsvp" | "guest-photos") {
    setKind(value);
    setLink("");
    setError("");
  }
  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => choose("rsvp")}
          className="rounded-md border border-home-line px-4 py-2 text-sm"
        >
          Open Invitation RSVP
        </button>
        <button
          type="button"
          onClick={() => choose("guest-photos")}
          className="rounded-md border border-home-line px-4 py-2 text-sm"
        >
          Authorized Photo Link
        </button>
      </div>
      {kind && (
        <form onSubmit={open} className="max-w-lg space-y-2">
          <label className="block text-sm">
            {kind === "rsvp" ? "Personal RSVP link" : "Authorized photo link"}
            <input
              type="url"
              required
              value={link}
              onChange={(e) => setLink(e.target.value)}
              className="mt-1 w-full rounded-md border border-home-line bg-white p-2"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            <button className="rounded-md bg-home-primary px-4 py-2 text-sm text-white">
              Open Link
            </button>
            <button
              type="button"
              onClick={() => {
                setKind(null);
                setLink("");
                setError("");
              }}
              className="text-sm"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

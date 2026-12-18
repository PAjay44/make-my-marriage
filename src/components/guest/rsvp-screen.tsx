"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { submitRsvp } from "@/app/guest-actions";
import { primary, secondary } from "@/components/events/styles";
import { Icon } from "@/components/homepage/icons";
import type { publicInvitation } from "@/modules/guest/invitation";
import { responses } from "@/modules/guest/schema";

function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
}

function timeLabel(time: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date("2000-01-01T" + time + ":00Z"));
}

export function RsvpScreen({
  token,
  invitation,
  hasAlbum,
}: {
  token: string;
  invitation: Awaited<ReturnType<typeof publicInvitation>>;
  hasAlbum: boolean;
}) {
  const [saved, setSaved] = useState(invitation?.choice);
  const [choice, setChoice] = useState(invitation?.choice);
  const [note, setNote] = useState(invitation?.note ?? "");
  const [editing, setEditing] = useState(!invitation?.choice);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function submit(data: FormData) {
    setError("");
    start(async () => {
      const result = await submitRsvp(token, data);
      if (result) setError(result);
      else {
        setSaved(choice);
        setEditing(false);
      }
    });
  }

  const event = invitation?.event;
  return (
    <main className="flex min-h-dvh flex-col bg-home-surface font-home-body text-home-ink">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-5 sm:px-8 sm:py-6">
        <span className="font-home-display text-2xl text-home-primary">
          Make My Marriage
        </span>
        <span className="rounded-full border border-home-line bg-home-paper px-2.5 py-1 text-xs text-home-muted sm:px-3.5 sm:text-sm">
          Private Event Invitation
        </span>
      </header>
      <div className="mx-auto flex w-full max-w-[42rem] grow flex-col justify-center px-4 py-2 pb-8 sm:px-6 sm:py-8">
        {invitation && event ? (
          <>
            <section className="rounded-xl border border-home-line bg-white p-5 shadow-sm sm:p-8">
              <div className="space-y-5">
                <div className="space-y-2 border-b border-home-line pb-5">
                  <p className="text-xs font-medium uppercase tracking-wide text-home-muted">
                    {invitation.brideName} &amp; {invitation.groomName} ·{" "}
                    {dateLabel(invitation.weddingDate)}
                  </p>
                  <h1 className="font-home-display text-[28px] leading-[34px] sm:text-[40px] sm:leading-[46px]">
                    {event.name}
                  </h1>
                  <p className="text-sm text-home-muted">
                    Dear{" "}
                    <strong className="text-home-ink">
                      {invitation.guestName}
                    </strong>
                    , we would be honored to celebrate with you. No account is
                    required to respond.
                  </p>
                </div>
                {hasAlbum && (
                  <Link
                    href={"/guest-photos/" + token}
                    className="inline-flex min-h-11 items-center gap-2 font-medium text-home-primary underline underline-offset-4"
                  >
                    View and share event photos
                  </Link>
                )}
                <div className="grid gap-3 rounded-lg border border-home-line bg-home-paper p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Icon
                      name="calendar"
                      className="mt-0.5 size-4 shrink-0 text-home-primary"
                    />
                    <div>
                      <p className="text-xs uppercase text-home-muted">
                        Date &amp; time
                      </p>
                      <p className="text-sm">
                        {dateLabel(event.date)} · {timeLabel(event.start)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Icon
                      name="pin"
                      className="mt-0.5 size-4 shrink-0 text-home-primary"
                    />
                    <div>
                      <p className="text-xs uppercase text-home-muted">Venue</p>
                      <p className="text-sm">
                        {event.venue}, {event.city}
                      </p>
                    </div>
                  </div>
                </div>
                {invitation.closed ? (
                  <div role="status" className="rounded-lg bg-home-paper p-4">
                    <h3 className="font-semibold">RSVP deadline closed</h3>
                    <p className="mt-1 text-sm">
                      The RSVP deadline for {event.name} has passed.{" "}
                      {saved && (
                        <>
                          Your recorded response is <strong>{saved}</strong>
                          .{" "}
                        </>
                      )}
                      Please contact {invitation.brideName} &amp;{" "}
                      {invitation.groomName} if you need to make a change.
                    </p>
                  </div>
                ) : editing ? (
                  <form action={submit} className="space-y-5">
                    <fieldset disabled={pending}>
                      <legend className="mb-3 font-medium">
                        {saved
                          ? "Update your response for "
                          : "Your response for "}
                        {event.name}
                      </legend>
                      <div className="grid gap-2 sm:grid-cols-3">
                        {responses.map((value) => (
                          <label
                            key={value}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-home-line px-3 py-2.5 text-sm hover:bg-home-paper has-focus-visible:ring-2 has-focus-visible:ring-home-primary sm:justify-center has-checked:border-home-primary has-checked:bg-[#edf5ee]"
                          >
                            <input
                              type="radio"
                              name="choice"
                              value={value}
                              required
                              checked={choice === value}
                              onChange={() => setChoice(value)}
                              className="sr-only"
                            />
                            <Icon
                              name={
                                value === "Attending"
                                  ? "task"
                                  : value === "Maybe"
                                    ? "clock"
                                    : "close"
                              }
                              className="size-4 shrink-0 text-home-primary"
                            />
                            {value}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <label className="block text-sm font-medium">
                      Dietary preferences or note{" "}
                      <span className="font-normal text-home-muted">
                        (optional)
                      </span>
                      <textarea
                        name="note"
                        rows={2}
                        placeholder="e.g. Vegetarian meal preference or arrival note"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="mt-2 w-full rounded-lg border border-home-line p-3"
                      />
                    </label>
                    {error && (
                      <p role="alert" className="text-sm text-red-800">
                        {error}
                      </p>
                    )}
                    <button disabled={pending} className={primary + " w-full"}>
                      {pending
                        ? "Saving…"
                        : saved
                          ? "Save updated RSVP"
                          : "Submit RSVP"}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div
                      role="status"
                      className="rounded-lg bg-[#e8f4e9] p-4 text-home-primary"
                    >
                      <h3 className="font-semibold">
                        Your RSVP for {event.name} is saved
                      </h3>
                      <p className="mt-1 text-sm">
                        Recorded as <strong>{saved}</strong>. You can update
                        your response until{" "}
                        {dateLabel(event.deadline || event.date)}
                        {!event.deadline && " at " + timeLabel(event.start)}.
                      </p>
                    </div>
                    <button
                      className={secondary + " w-full"}
                      onClick={() => setEditing(true)}
                    >
                      Update Response
                    </button>
                  </div>
                )}
                <p className="text-center text-xs text-home-muted">
                  Respond by {dateLabel(event.deadline || event.date)}
                  {!event.deadline && " at " + timeLabel(event.start)}.
                </p>
              </div>
            </section>
            <p className="mt-5 text-center text-xs text-home-muted">
              This link is private to {invitation.guestName} for {event.name}.
            </p>
          </>
        ) : (
          <section className="rounded-xl border border-home-line bg-white p-8 text-center">
            <h1 className="font-home-display text-4xl">
              Invitation unavailable
            </h1>
            <p className="mt-3 text-sm text-home-muted">
              Contact the wedding hosts to request your invitation.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

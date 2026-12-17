"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { EventView } from "@/modules/events/schema";
import { eventSchema } from "@/modules/events/schema";
import { saveEvent } from "@/app/weddings/[id]/events/actions";
import { primary, secondary } from "./styles";
export type Mode = "create" | "details" | "edit" | "delete" | "manager";
const input =
  "mt-1 block min-h-11 w-full rounded-lg border border-home-line bg-white px-3 text-base font-normal";
export function EventDialog({
  weddingId,
  mode,
  event: e,
  close,
  change,
}: {
  weddingId: string;
  mode: Mode;
  event?: EventView;
  close: () => void;
  change: (mode: Mode) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const key = useRef("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const [name, setName] = useState(e?.name ?? "");
  const router = useRouter();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const form = mode === "create" || mode === "edit";
  const title = form
    ? mode === "create"
      ? "Create event"
      : "Edit event"
    : mode === "manager"
      ? "Invite Event Manager"
      : mode === "delete"
        ? "Delete event?"
        : e?.name;
  function submit(action: string, values: FormData) {
    if (form) {
      const parsed = eventSchema.safeParse(Object.fromEntries(values));
      if (!parsed.success) {
        setError(parsed.error.issues[0].message);
        return;
      }
    }
    setError("");
    start(async () => {
      try {
        key.current ||= crypto.randomUUID();
        const msg = await saveEvent(
          weddingId,
          e?.id ?? key.current,
          e?.version ?? 0,
          action,
          values,
        );
        router.refresh();
        if (msg) setError(msg);
        else close();
      } catch {
        setError("Connection interrupted. Please try again.");
      }
    });
  }
  function field(
    label: string,
    key: "date" | "start" | "end" | "city" | "venue" | "dress",
    type = "text",
  ) {
    return (
      <label className="text-sm font-medium">
        {label}
        <input
          className={input}
          type={type}
          name={key}
          defaultValue={e?.[key]}
          required={key !== "dress"}
        />
      </label>
    );
  }
  return (
    <dialog
      ref={ref}
      onCancel={(ev) => {
        if (busy) ev.preventDefault();
      }}
      onClose={close}
      aria-labelledby="ceremony-title"
      className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full max-w-none overflow-auto rounded-t-2xl border border-home-line bg-white p-5 text-home-ink shadow-xl backdrop:bg-black/40 sm:inset-0 sm:m-auto sm:max-w-[560px] sm:rounded-2xl sm:p-7"
    >
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="home-eyebrow">
            {mode === "manager" ? "Event manager" : "Ceremony details"}
          </p>
          <h2
            id="ceremony-title"
            className="mt-1 break-words font-home-display text-3xl"
          >
            {title}
          </h2>
        </div>
        <button
          aria-label="Close dialog"
          disabled={busy}
          onClick={close}
          className="size-10 text-xl"
        >
          ×
        </button>
      </header>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {form ? (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            submit(mode, new FormData(ev.currentTarget));
          }}
        >
          <fieldset
            disabled={busy}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {mode === "create" && (
              <div className="sm:col-span-2">
                <p className="mb-2 text-xs text-home-muted">Quick presets</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Haldi Ceremony",
                    "Mehendi Afternoon",
                    "Sangeet Night",
                    "Cocktail Dinner",
                    "Reception",
                  ].map((p) => (
                    <button
                      type="button"
                      key={p}
                      onClick={() => setName(p)}
                      className="rounded-full border border-home-line px-3 py-1 text-xs"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <label className="text-sm font-medium">
              Event name
              <input
                name="name"
                className={input}
                required
                value={name}
                onChange={(ev) => setName(ev.target.value)}
              />
            </label>
            <label className="text-sm font-medium">
              Status
              <select
                name="status"
                className={input}
                defaultValue={e?.status ?? "Planning"}
              >
                <option>Planning</option>
                <option>Confirmed</option>
              </select>
            </label>
            {field("Date", "date", "date")}
            <label className="text-sm font-medium">
              Schedule visibility
              <select
                className={input}
                name="visibility"
                defaultValue={e?.visibility ?? "Private"}
              >
                <option>Private</option>
                <option>Public</option>
              </select>
            </label>
            {field("Start time", "start", "time")}
            {field("End time", "end", "time")}
            {field("Venue name", "venue")}
            {field("City or location", "city")}
            {field("Dress code (optional)", "dress")}
            <label className="text-sm font-medium sm:col-span-2">
              Guest notes (optional)
              <textarea
                className={input + " py-2"}
                name="notes"
                defaultValue={e?.notes}
              />
            </label>
          </fieldset>
          <footer className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              className={secondary}
              onClick={close}
              disabled={busy}
            >
              Cancel
            </button>
            <button className={primary} disabled={busy}>
              {busy ? "Saving…" : "Save event"}
            </button>
          </footer>
        </form>
      ) : mode === "details" && e ? (
        <>
          <dl className="divide-y divide-home-line">
            {[
              ["Date & Time", e.date + " · " + e.start + " – " + e.end],
              ["Venue", e.venue + ", " + e.city],
              ["Status", e.status],
              ["Schedule visibility", e.visibility],
              ["Dress code", e.dress],
              ["Event manager", e.manager || "Unassigned"],
              ["Pending invitation", e.pending],
              ["Notes for guests", e.notes],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="py-2">
                  <dt className="text-xs text-home-muted">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
          </dl>
          <footer className="mt-5 flex justify-end gap-2">
            <button className={secondary} onClick={() => change("edit")}>
              Edit event
            </button>
            <Link
              className={secondary}
              href={"/weddings/" + weddingId + "/tasks?event=" + e.id}
            >
              Event Tasks
            </Link>
            <button className={primary} onClick={close}>
              Done
            </button>
          </footer>
        </>
      ) : mode === "delete" ? (
        <>
          <p>
            Remove <strong>{e?.name}</strong> from the wedding schedule? Its
            manager assignment and pending invitation will also be removed.
          </p>
          <footer className="mt-5 flex justify-end gap-2">
            <button disabled={busy} className={secondary} onClick={close}>
              Cancel
            </button>
            <button
              disabled={busy}
              className="rounded-lg bg-red-800 px-5 py-2 text-white"
              onClick={() => submit("delete", new FormData())}
            >
              Delete event
            </button>
          </footer>
        </>
      ) : (
        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            submit("invite-manager", new FormData(ev.currentTarget));
          }}
          className="space-y-4"
        >
          <p className="text-sm text-home-muted">
            Assign one manager to {e?.name}. The invitation grants access to
            this ceremony once accepted.
          </p>
          {(e?.manager || e?.pending) && (
            <div className="rounded-xl border border-home-line bg-home-paper p-3 text-sm">
              {e.manager && <p>Active manager · {e.manager}</p>}
              {e.pending && <p className="break-all">Pending · {e.pending}</p>}
              <button
                type="button"
                disabled={busy}
                className="mt-2 text-red-800 underline"
                onClick={() => submit("remove-manager", new FormData())}
              >
                Remove assignment and invitation
              </button>
            </div>
          )}
          <label className="block text-sm font-medium">
            Manager email address
            <input className={input} type="email" name="email" required />
          </label>
          <label className="block text-sm font-medium">
            Full name (optional)
            <input className={input} name="managerName" />
          </label>
          <p className="text-sm text-home-muted">
            A new invitation replaces the pending link. The current manager
            keeps access until the new manager accepts.
          </p>
          <footer className="flex justify-end gap-2">
            <button
              type="button"
              className={secondary}
              disabled={busy}
              onClick={close}
            >
              Cancel
            </button>
            <button className={primary} disabled={busy}>
              Send manager invite
            </button>
          </footer>
        </form>
      )}
    </dialog>
  );
}

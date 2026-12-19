"use client";
import { useState } from "react";
import { Icon } from "@/components/homepage/icons";
import type { EventView } from "@/modules/events/schema";
import { EventDialog, type Mode } from "./event-dialog";
import { primary, secondary } from "./styles";
export function EventsScreen({
  weddingId,
  events,
  create,
  selected,
  manage = false,
}: {
  weddingId: string;
  events: EventView[];
  create: boolean;
  selected?: string;
  manage?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Events");
  const [modal, setModal] = useState<{ mode: Mode; event?: EventView } | null>(
    () => {
      const event = events.find((e) => e.id === selected);
      return create
        ? { mode: "create" }
        : event
          ? { mode: manage ? "manager" : "details", event }
          : null;
    },
  );
  const term = query.trim().toLowerCase();
  const filtered = events.filter(
    (e) =>
      (status === "All Events" || e.status === status) &&
      [e.name, e.venue, e.city].some((v) => v.toLowerCase().includes(term)),
  );
  const confirmed = events.filter((e) => e.status === "Confirmed").length;
  const counts = [
    ["Total Ceremonies", events.length],
    ["Confirmed Venues", confirmed],
    ["In Planning", events.length - confirmed],
    ["Celebration Days", new Set(events.map((e) => e.date)).size],
  ];
  return (
    <main className="mx-auto w-full max-w-[1200px] space-y-5 px-4 py-6 font-home-body sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="home-eyebrow">Wedding itinerary</p>
          <h1 className="mt-1 font-home-display text-4xl sm:text-5xl">
            Wedding Events
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-home-muted">
            Organize every ceremony, venue, and dress code in one chronological
            schedule.
          </p>
        </div>
        <button
          className={primary}
          onClick={() => setModal({ mode: "create" })}
        >
          ＋ Create Event
        </button>
      </header>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {counts.map(([label, n]) => (
          <div
            key={label}
            className="rounded-xl border border-home-line bg-white p-4"
          >
            <p className="text-sm text-home-muted">{label}</p>
            <p className="mt-1 font-home-display text-3xl">{n}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <input
          aria-label="Search events"
          type="search"
          placeholder="Search events, venues or cities"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-lg border border-home-line bg-white px-4"
        />
        <select
          aria-label="Filter by status"
          className={secondary}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          {["All Events", "Confirmed", "Planning"].map((s) => (
            <option key={s} value={s}>
              {s === "Planning" ? "In Planning" : s}
            </option>
          ))}
        </select>
      </div>
      {!filtered.length ? (
        <section className="rounded-2xl border border-dashed border-home-line bg-home-paper px-4 py-12 text-center">
          <Icon name="calendar" className="mx-auto size-9 text-home-primary" />
          <h2 className="my-3 font-home-display text-3xl">
            {events.length
              ? "No matching events"
              : "Plan your first wedding ceremony"}
          </h2>
          <p className="mb-6 text-sm text-home-muted">
            {events.length
              ? "Try clearing your search or switching the status filter."
              : "Add Mehendi, Sangeet, Haldi, or Reception with dates, venues and dress codes."}
          </p>
          <button
            className={primary}
            onClick={() => {
              if (events.length) {
                setQuery("");
                setStatus("All Events");
              } else setModal({ mode: "create" });
            }}
          >
            {events.length ? "Reset filters" : "＋ Create your first event"}
          </button>
        </section>
      ) : (
        filtered.map((e) => {
          const day = new Date(e.date + "T12:00:00Z");
          return (
            <article
              key={e.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-home-line bg-white p-4 sm:p-5 xl:flex-row xl:items-center"
            >
              <div className="flex min-w-0 items-start gap-4">
                <time
                  dateTime={e.date}
                  className="flex w-16 shrink-0 flex-col items-center rounded-xl border border-home-line bg-home-paper py-2 text-[11px] uppercase text-home-muted"
                >
                  {day.toLocaleDateString("en-IN", {
                    month: "short",
                    timeZone: "UTC",
                  })}
                  <span className="font-home-display text-3xl text-home-ink">
                    {day.getUTCDate()}
                  </span>
                  {day.toLocaleDateString("en-IN", {
                    weekday: "short",
                    timeZone: "UTC",
                  })}
                </time>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-words font-home-display text-2xl">
                      {e.name}
                    </h2>
                    <span
                      className={
                        "rounded-full px-2 py-1 text-xs " +
                        (e.status === "Planning"
                          ? "bg-home-amber-soft"
                          : "bg-home-green-soft")
                      }
                    >
                      {e.status === "Planning" ? "In Planning" : "Confirmed"}
                    </span>
                  </div>
                  <p className="mt-2 break-words text-[13px] text-home-muted">
                    {e.start} – {e.end} · {e.venue}, {e.city}
                  </p>
                  <p className="mt-1 break-words text-[13px] text-home-muted">
                    {e.manager ||
                      (e.pending
                        ? "Manager invitation pending"
                        : "Manager unassigned")}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["manager", "details", "edit", "delete"] as const).map(
                  (mode) => (
                    <button
                      className={
                        secondary + (mode === "delete" ? " text-red-800" : "")
                      }
                      key={mode}
                      onClick={() => setModal({ mode, event: e })}
                    >
                      {mode === "manager"
                        ? e.manager || e.pending
                          ? "Manager"
                          : "Invite Manager"
                        : mode[0].toUpperCase() + mode.slice(1)}
                    </button>
                  ),
                )}
              </div>
            </article>
          );
        })
      )}
      {modal && (
        <EventDialog
          key={(modal.event?.id ?? "new") + modal.mode}
          weddingId={weddingId}
          mode={modal.mode}
          event={events.find((event) => event.id === modal.event?.id)}
          close={() => setModal(null)}
          change={(mode) => setModal({ ...modal, mode })}
        />
      )}
    </main>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import type { teamWorkspace } from "@/modules/team-workspace/service";
import { VendorIcon } from "@/components/vendor/vendor-icon";

type Data = NonNullable<Awaited<ReturnType<typeof teamWorkspace>>>;
const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount / 100);
const field =
  "min-h-11 rounded-lg border border-home-line bg-white px-3 text-sm text-home-ink focus-visible:outline-2 focus-visible:outline-home-primary";

export function TeamVendorOverview({
  vendors,
  events,
  tools,
}: {
  vendors: Data["vendors"];
  events: { id: string; name: string }[];
  tools: { id: string; name: string }[];
}) {
  const [query, setQuery] = useState("");
  const [eventId, setEventId] = useState("");
  const eventName = (id: string) =>
    events.find((e) => e.id === id)?.name ?? "Event";
  const bookingsFor = (vendor: Data["vendors"][number]) =>
    vendor.bookings.filter(
      (b) => !eventId || b.events.some((e) => e.eventId === eventId),
    );
  const scoped = vendors.filter((v) => !eventId || bookingsFor(v).length > 0);
  const bookings = scoped.flatMap(bookingsFor);
  const booked = bookings.reduce((sum, b) => sum + b.amount, 0);
  const paid = bookings.reduce((sum, b) => sum + b.paid, 0);
  const search = query.trim().toLocaleLowerCase();
  const visible = scoped.filter((v) =>
    [v.name, v.category, ...bookingsFor(v).map((b) => b.description)].some(
      (value) => value.toLocaleLowerCase().includes(search),
    ),
  );

  return (
    <section className="space-y-6" aria-label="Vendor overview">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Vendors", String(scoped.length)],
          ["Booked value", currency(booked)],
          ["Paid", currency(paid)],
          ["Outstanding", currency(booked - paid)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-home-line bg-white p-4 sm:p-5"
          >
            <p className="text-sm text-home-muted">{label}</p>
            <p className="mt-2 break-words font-home-display text-2xl text-home-primary sm:text-3xl">
              {value}
            </p>
          </div>
        ))}
      </div>
      <p className="text-xs text-home-muted">
        Shared bookings are counted once. Event totals include the full shared
        booking.
      </p>
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-home-line bg-white p-4">
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm font-medium">
          Search vendors
          <input
            className={field}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, category or service"
          />
        </label>
        <label className="flex min-w-40 flex-col gap-1 text-sm font-medium">
          Event
          <select
            className={field}
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
          >
            <option value="">All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-home-display text-3xl">Vendor bookings</h2>
        <span className="text-sm text-home-muted">
          {visible.length} vendors
        </span>
      </div>
      {!visible.length && (
        <p className="rounded-xl border border-home-line bg-white p-6 text-home-muted">
          No vendors match this view.
        </p>
      )}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        {visible.map((vendor) => {
          const list = bookingsFor(vendor);
          const total = list.reduce((sum, b) => sum + b.amount, 0);
          const received = list.reduce((sum, b) => sum + b.paid, 0);
          const allowed = tools.filter((t) =>
            list.some((b) => b.events.some((e) => e.eventId === t.id)),
          );
          return (
            <article
              key={vendor.id}
              className="overflow-hidden rounded-2xl border border-home-line bg-white"
            >
              <div className="flex items-center gap-3 p-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-home-green-soft text-home-primary">
                  <VendorIcon name="empty" className="size-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-home-muted">
                    {vendor.category}
                  </p>
                  <h3 className="break-words font-home-display text-2xl">
                    {vendor.name}
                  </h3>
                </div>
              </div>
              <div className="mx-5 rounded-xl bg-[#f5f1e9] p-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-home-muted">Booked</p>
                    <p className="font-semibold">{currency(total)}</p>
                  </div>
                  <div>
                    <p className="text-home-muted">Paid</p>
                    <p className="font-semibold text-home-primary">
                      {currency(received)}
                    </p>
                  </div>
                </div>
                <div
                  role="progressbar"
                  aria-label="Payment progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={
                    total > 0
                      ? Math.min(
                          100,
                          Math.max(0, Math.round((received / total) * 100)),
                        )
                      : 0
                  }
                  className="mt-3 h-2 overflow-hidden rounded-full bg-[#ddd6c9]"
                >
                  <div
                    className="h-full rounded-full bg-home-primary"
                    style={{
                      width: `${total > 0 ? Math.min(100, Math.max(0, (received / total) * 100)) : 0}%`,
                    }}
                  />
                </div>
                <p className="mt-2 text-sm text-home-muted">
                  Balance {currency(total - received)}
                </p>
              </div>
              <div className="space-y-3 p-5">
                {list.map((b, i) => (
                  <div key={i} className="border-t border-home-line pt-3">
                    <p className="text-sm font-semibold">{b.description}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {b.events.map((e) => (
                        <span
                          key={e.eventId}
                          className="rounded-full bg-home-green-soft px-2.5 py-1 text-xs text-home-primary"
                        >
                          {eventName(e.eventId)} · {e.status}
                        </span>
                      ))}
                    </div>
                    {b.due && (
                      <p className="mt-2 text-xs text-home-muted">
                        Payment due {b.due}
                      </p>
                    )}
                  </div>
                ))}
                {allowed.length ? (
                  <div className="flex flex-wrap gap-2">
                    {allowed.map((e) => (
                      <Link
                        key={e.id}
                        href={`/managed-events/${e.id}/vendors`}
                        className="inline-flex min-h-10 items-center rounded-lg border border-home-line px-3 text-sm font-medium text-home-primary hover:border-home-primary"
                      >
                        {e.name} vendor tools →
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-home-muted">Read-only overview</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {!!tools.length && (
        <div className="rounded-xl border border-home-line bg-white p-5">
          <h3 className="font-home-display text-xl">Assigned event tools</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {tools.map((e) => (
              <Link
                key={e.id}
                href={`/managed-events/${e.id}/vendors`}
                className="inline-flex min-h-10 items-center rounded-lg bg-home-primary px-3 text-sm font-medium text-white hover:bg-home-primary-hover"
              >
                {e.name} vendor tools →
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

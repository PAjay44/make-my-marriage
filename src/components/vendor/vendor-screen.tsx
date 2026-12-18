"use client";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { findVendors, saveVendor } from "@/app/vendor-actions";
import {
  categories,
  serviceStatuses,
  type Booking,
} from "@/modules/vendor/schema";
import type { vendorBoard } from "@/modules/vendor/service";
import type { Place } from "@/modules/vendor/places";
import { primary, secondary } from "@/components/events/styles";
import { PlaceCard } from "./place-card";
import { VendorIcon } from "./vendor-icon";

type Board = Awaited<ReturnType<typeof vendorBoard>>;
type Vendor = Board["vendors"][number];
type ViewBooking = Vendor["bookings"][number];
type Mode =
  | "find"
  | "create"
  | "created"
  | "edit"
  | "details"
  | "booking"
  | "services"
  | "service"
  | "Payment"
  | "Correction"
  | "Refund"
  | "archive"
  | null;
const input =
  "mt-1 block min-h-11 w-full rounded-lg border border-home-line bg-white px-3 text-base font-normal";
const panel = "rounded-xl border border-home-line bg-white p-5";
const currency = (n: number | null) =>
  n === null
    ? "Restricted"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(n / 100);
const today = () => new Date().toISOString().slice(0, 10);
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {children}
    </label>
  );
}
function Dialog({
  title,
  close,
  children,
  page = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  page?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!page && dialog && !dialog.open) dialog.showModal();
  }, [page]);
  if (page)
    return (
      <section className="mx-auto w-full max-w-6xl space-y-4 p-4 md:p-8">
        <button type="button" className={secondary} onClick={close}>
          ← Back
        </button>
        <h1 className="font-home-display text-4xl md:text-5xl">{title}</h1>
        {children}
      </section>
    );
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%_-_1.5rem)] max-w-2xl overflow-y-auto rounded-2xl border border-home-line bg-home-paper p-5 text-home-ink shadow-xl backdrop:bg-black/40 md:p-8"
    >
      <div className="sticky top-0 z-10 mb-5 flex items-center justify-between gap-3 bg-home-paper py-1">
        <h2 className="font-home-display text-3xl">{title}</h2>
        <button type="button" autoFocus className={secondary} onClick={close}>
          Close
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function VendorScreen({
  weddingId,
  board,
}: {
  weddingId: string;
  board: Board;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [view, setView] = useState<"find" | "details" | "services" | null>(
    null,
  );
  const [selected, setSelected] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [eventId, setEventId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [eventFilter, setEventFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [resultCategory, setResultCategory] = useState("Photography");
  const [searched, setSearched] = useState(false);
  const [searchError, setSearchError] = useState("");
  const searchForm = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState({ name: "", location: "", category: "" });
  const [duplicateId, setDuplicateId] = useState("");
  const [bookingStructure, setBookingStructure] = useState<"shared" | "single">(
    "shared",
  );
  const [coveredEvents, setCoveredEvents] = useState<string[]>([]);
  const [agreedAmount, setAgreedAmount] = useState("");
  const [busy, start] = useTransition();
  const { access, vendors } = board;
  const vendor = vendors.find((v) => v._id === selected);
  const booking = vendor?.bookings.find((b) => b.id === bookingId);
  const service = booking?.events.find((e) => e.eventId === eventId);
  const eventName = (id: string) =>
    access.events.find((e) => e.id === id)?.name ?? "Event";
  const visible = vendors.filter(
    (v) =>
      v.archived === showArchived &&
      (v.name + " " + v.location).toLowerCase().includes(query.toLowerCase()) &&
      (!category || v.category === category) &&
      (!eventFilter ||
        v.bookings.some((b) =>
          b.events.some((e) => e.eventId === eventFilter),
        )),
  );
  const activeVendors = vendors.filter((v) => !v.archived);
  const allBookings = activeVendors.flatMap((v) => v.bookings);
  const financial = access.admin || access.events.some((e) => e.payment);
  function open(next: Mode, id = selected, bid = "", eid = "") {
    setError("");
    setDuplicateId("");
    setNotice("");
    setSelected(id);
    setBookingId(bid);
    setEventId(eid);
    setMode(next);
    if (next === "find" || next === "details" || next === "services")
      setView(next);
    if (next === "find") {
      setPlaces([]);
      setSearched(false);
      setSearchError("");
    }
    if (next === "create") setDraft({ name: "", location: "", category: "" });
    if (next === "booking") {
      setBookingStructure("shared");
      setCoveredEvents([]);
      setAgreedAmount("");
    }
  }
  function close() {
    setError("");
    if (mode === "services") {
      setMode("details");
      setView("details");
    } else if (mode === "details" || mode === "find" || mode === "created") {
      setMode(null);
      setView(null);
    } else setMode(view);
  }
  function submit(e: FormEvent<HTMLFormElement>, operation: string) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    if (
      operation === "booking" &&
      coveredEvents.length < (bookingStructure === "shared" ? 2 : 1)
    ) {
      setError(
        bookingStructure === "shared"
          ? "Select at least two events for a shared package."
          : "Select an event for this service.",
      );
      return;
    }
    data.set("operation", operation);
    const createdId = operation === "create" ? crypto.randomUUID() : "";
    if (createdId) data.set("id", createdId);
    if (selected && operation !== "create") data.set("id", selected);
    if (vendor) data.set("version", String(vendor.version));
    if (bookingId) data.set("booking", bookingId);
    if (eventId) data.set("event", eventId);
    setError("");
    start(async () => {
      const result = await saveVendor(weddingId, data);
      if (result) {
        setError(result);
        if (operation === "create" && result.includes("Confirm duplicate")) {
          const name = String(data.get("name") ?? "")
            .trim()
            .toLowerCase();
          const location = String(data.get("location") ?? "").trim();
          setDuplicateId(
            vendors.find(
              (v) =>
                !v.archived &&
                v.name.toLowerCase() === name &&
                v.location === location,
            )?._id ?? "",
          );
        }
        return;
      }
      if (operation === "archive") {
        setMode(null);
        setView(null);
      } else if (operation === "create") {
        setSelected(createdId);
        setMode("created");
        setView(null);
      } else setMode(view);
      setNotice("Changes saved.");
      router.refresh();
    });
  }
  function search(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setResultCategory(String(data.get("category") ?? "Photography"));
    setError("");
    setSearchError("");
    setSearched(false);
    setPlaces([]);
    start(async () => {
      const result = await findVendors(
        weddingId,
        String(data.get("category")),
        String(data.get("location")),
      );
      if (result.error) setSearchError(result.error);
      else {
        setPlaces(result.places);
        setSearched(true);
      }
    });
  }
  function checkDuplicate(form: HTMLFormElement) {
    const data = new FormData(form);
    const name = String(data.get("name") ?? "")
      .trim()
      .toLowerCase();
    const location = String(data.get("location") ?? "").trim();
    const match = name
      ? vendors.find(
          (v) =>
            !v.archived &&
            v.name.toLowerCase() === name &&
            v.location === location,
        )
      : undefined;
    setDuplicateId(match?._id ?? "");
    if (error.includes("Confirm duplicate")) setError("");
  }
  const submitButtons = (label: string) => (
    <div className="mt-5 flex justify-end gap-3">
      <button type="button" className={secondary} onClick={close}>
        Cancel
      </button>
      <button disabled={busy} className={primary}>
        {busy ? "Saving…" : label}
      </button>
    </div>
  );
  const eventLabel = (b: ViewBooking | Booking) =>
    b.events.map((e) => eventName(e.eventId)).join(", ");
  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
      {!view && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
                Services & Expenses
              </p>
              <h1 className="font-home-display text-4xl md:text-5xl">
                Vendor Management
              </h1>
              <p className="mt-2 text-home-muted">
                {access.admin
                  ? "Discover wedding partners, manage single-event or shared packages, and track offline payments."
                  : "Manage services for your authorized events."}
              </p>
            </div>
            {access.admin && (
              <div className="flex flex-wrap gap-2">
                <button
                  className={secondary}
                  onClick={() => open("create", "")}
                >
                  <VendorIcon name="edit" className="size-4" />
                  Add Manually
                </button>
                <button className={primary} onClick={() => open("find", "")}>
                  <VendorIcon name="discover" className="size-4" />
                  Find Vendors
                </button>
              </div>
            )}
          </div>
          {notice && (
            <p role="status" className="rounded-lg bg-[#d0e8d9] p-3">
              {notice}
            </p>
          )}
          {!access.admin && (
            <section className="flex flex-wrap items-center gap-3 rounded-xl border border-home-line bg-home-paper p-4 text-sm">
              <VendorIcon name="info" className="size-5 text-home-primary" />
              <p className="flex-1">
                Showing vendors for your authorized events. Shared package
                amounts are visible only when all covered events allow payment
                access.
              </p>
              <span className="rounded-full border border-home-line bg-white px-3 py-1">
                Event scope
              </span>
            </section>
          )}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {[
              [
                "Total Vendors",
                String(vendors.filter((v) => !v.archived).length),
                `${activeVendors.filter((v) => !v.bookings.length).length} discovery leads`,
              ],
              [
                "Active Bookings",
                String(
                  vendors.filter((v) => !v.archived).flatMap((v) => v.bookings)
                    .length,
                ),
                `Across ${new Set(allBookings.flatMap((b) => b.events.map((e) => e.eventId))).size} events`,
              ],
              ...(financial
                ? [
                    [
                      "Amount Paid",
                      currency(
                        allBookings.reduce((sum, b) => sum + (b.paid ?? 0), 0),
                      ),
                      access.admin
                        ? "Offline records"
                        : "Authorized offline records",
                    ],
                    [
                      "Balance Due",
                      currency(
                        allBookings.reduce(
                          (sum, b) => sum + (b.amount ?? 0) - (b.paid ?? 0),
                          0,
                        ),
                      ),
                      "Packages counted once",
                    ],
                  ]
                : []),
            ].map(([label, value, caption]) => (
              <div key={label} className={panel + " max-sm:p-3"}>
                <p className="text-sm text-home-muted">{label}</p>
                <p
                  className={`mt-2 break-words font-home-display text-2xl tabular-nums sm:text-3xl ${label === "Balance Due" ? "text-amber-800" : label === "Active Bookings" ? "text-home-primary" : ""}`}
                >
                  {value}
                </p>
                <p className="mt-1 text-xs text-home-muted">{caption}</p>
              </div>
            ))}
          </div>
          <section
            aria-label="Filter vendors"
            className="flex flex-wrap items-center gap-3 rounded-xl border border-home-line bg-white p-4"
          >
            {access.admin && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={showArchived}
                  onChange={(e) => setShowArchived(e.target.checked)}
                />
                Archived vendors
              </label>
            )}
            <div className="relative min-w-52 flex-1">
              <VendorIcon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-home-muted"
              />
              <input
                aria-label="Search vendors"
                type="search"
                placeholder="Search vendors by name or location"
                className="min-h-11 w-full rounded-lg border border-home-line bg-home-paper pl-9 pr-3"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-home-muted">
              Category
              <select
                aria-label="Category filter"
                className="min-h-11 rounded-lg border border-home-line bg-home-paper px-3 text-home-ink"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-home-muted">
              Event
              <select
                aria-label="Event filter"
                className="min-h-11 rounded-lg border border-home-line bg-home-paper px-3 text-home-ink"
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
              >
                <option value="">All Events</option>
                {access.events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          </section>
          <section
            aria-label="Vendor directory"
            className="overflow-hidden rounded-xl border border-home-line bg-white"
          >
            {visible.length ? (
              <>
                <div className="space-y-3 p-4 md:hidden">
                  {visible.map((v) => (
                    <article
                      key={v._id}
                      className="space-y-2 rounded-lg border border-home-line bg-home-paper p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="font-semibold">{v.name}</h2>
                        <span className="rounded-full bg-[#d0e8d9] px-2 py-1 text-xs">
                          {v.archived
                            ? "Archived"
                            : v.bookings.length
                              ? "Booked"
                              : "Lead"}
                        </span>
                      </div>
                      <p className="text-sm text-home-muted">
                        {v.category} · {v.location || "Location not added"}
                      </p>
                      <p className="text-sm">
                        {[
                          ...new Set(
                            v.bookings.flatMap((b) =>
                              b.events.map((e) => eventName(e.eventId)),
                            ),
                          ),
                        ].join(", ") || "Unlinked"}
                      </p>
                      {financial && (
                        <p className="text-sm text-home-muted">
                          Due{" "}
                          {v.bookings.some(
                            (b) => b.amount === null || b.paid === null,
                          )
                            ? "Restricted"
                            : !v.bookings.length
                              ? "—"
                              : currency(
                                  v.bookings.reduce(
                                    (n, b) =>
                                      n + (b.amount ?? 0) - (b.paid ?? 0),
                                    0,
                                  ),
                                )}
                        </p>
                      )}
                      <button
                        className={secondary}
                        onClick={() => open("details", v._id)}
                      >
                        View Details
                      </button>
                    </article>
                  ))}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-home-surface text-xs tracking-wide text-home-muted uppercase">
                      <tr>
                        {[
                          "Vendor",
                          "Category",
                          "Linked Events",
                          "Status",
                          ...(financial ? ["Agreed / Due"] : []),
                          "Actions",
                        ].map((h) => (
                          <th key={h} className="px-4 py-3">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((v) => (
                        <tr key={v._id} className="border-t border-home-line">
                          <td className="px-4 py-4 font-semibold">
                            {v.name}
                            <p className="font-normal text-home-muted">
                              {v.location}
                            </p>
                          </td>
                          <td className="px-4">{v.category}</td>
                          <td className="px-4">
                            {[
                              ...new Set(
                                v.bookings.flatMap((b) =>
                                  b.events.map((e) => eventName(e.eventId)),
                                ),
                              ),
                            ].join(", ") || "Unlinked"}
                          </td>
                          <td className="px-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${v.archived ? "bg-home-surface text-home-muted" : v.bookings.length ? "bg-[#d0e8d9] text-home-primary" : "bg-amber-50 text-amber-900"}`}
                            >
                              {v.archived
                                ? "Archived"
                                : v.bookings.length
                                  ? "Booked"
                                  : "Lead"}
                            </span>
                          </td>
                          {financial && (
                            <td className="px-4">
                              {v.bookings.some(
                                (b) => b.amount === null || b.paid === null,
                              )
                                ? "Restricted"
                                : !v.bookings.length
                                  ? "—"
                                  : currency(
                                      v.bookings.reduce(
                                        (s, b) => s + (b.amount ?? 0),
                                        0,
                                      ),
                                    )}
                              {v.bookings.length > 0 &&
                                !v.bookings.some(
                                  (b) => b.amount === null || b.paid === null,
                                ) && (
                                  <p className="text-home-muted">
                                    {currency(
                                      v.bookings.reduce(
                                        (s, b) =>
                                          s + (b.amount ?? 0) - (b.paid ?? 0),
                                        0,
                                      ),
                                    )}{" "}
                                    due
                                  </p>
                                )}
                            </td>
                          )}
                          <td className="px-4">
                            <button
                              className={secondary}
                              onClick={() => open("details", v._id)}
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="p-10 text-center">
                <h2 className="font-home-display text-2xl">No vendors found</h2>
                <p className="mt-2 text-home-muted">
                  Add a trusted contact or adjust your filters.
                </p>
              </div>
            )}
          </section>
        </>
      )}
      {(view || mode === "booking") && (
        <Dialog
          page
          close={close}
          title={
            mode === "booking"
              ? "Book Vendor Services"
              : view === "find"
                ? "Find Wedding Vendors"
                : view === "services"
                  ? "Event Services & Payment Ledger"
                  : (vendor?.name ?? "Vendor Details")
          }
        >
          {(mode === view || mode === "booking") && error && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 p-3 text-red-900"
            >
              {error}
            </p>
          )}
          {view === "find" && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold tracking-[.16em] text-home-muted uppercase">
                    Google Places Discovery
                  </p>
                  <p className="text-home-muted">
                    Search local wedding businesses and save them to your vendor
                    directory.
                  </p>
                </div>
                <button
                  type="button"
                  className={secondary}
                  onClick={() => open("create", "")}
                >
                  <VendorIcon name="edit" className="mr-2 size-4" /> Add
                  Manually
                </button>
              </div>
              <form
                ref={searchForm}
                className="grid items-end gap-3 rounded-xl border border-home-line bg-white p-4 md:grid-cols-[1fr_1.3fr_auto]"
                onSubmit={search}
              >
                <Field label="Category">
                  <select name="category" className={input}>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Location">
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    name="location"
                    className={input}
                    placeholder="Mumbai"
                  />
                </Field>
                <button disabled={busy} className={primary}>
                  <VendorIcon name="search" className="size-4" />{" "}
                  {busy ? "Searching…" : "Search Places"}
                </button>
              </form>
              <div className="flex items-start gap-3 rounded-lg border border-home-line bg-home-paper p-3 text-sm text-home-muted">
                <VendorIcon
                  name="info"
                  className="size-5 shrink-0 text-home-primary"
                />
                <p>
                  Discovery results are unconfirmed leads. Adding a vendor
                  creates a profile. Bookings are managed separately.
                </p>
              </div>
              {busy && (
                <div
                  role="status"
                  aria-label="Searching for vendors"
                  className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                >
                  {[0, 1, 2].map((n) => (
                    <div
                      key={n}
                      className="space-y-3 rounded-xl border border-home-line bg-white p-4 motion-safe:animate-pulse"
                    >
                      <div className="h-32 rounded-lg bg-home-surface" />
                      <div className="h-4 w-2/3 rounded bg-home-surface" />
                      <div className="h-3 w-full rounded bg-home-surface" />
                    </div>
                  ))}
                </div>
              )}
              {searchError && !busy && (
                <section
                  role="alert"
                  className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-6"
                >
                  <VendorIcon name="alert" className="size-6 text-amber-800" />
                  <h2 className="font-home-display text-2xl">
                    Vendor search unavailable
                  </h2>
                  <p className="text-sm">{searchError}</p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={primary}
                      onClick={() => searchForm.current?.requestSubmit()}
                    >
                      Retry Search
                    </button>
                    <button
                      type="button"
                      className={secondary}
                      onClick={() => open("create", "")}
                    >
                      Add Vendor Manually
                    </button>
                  </div>
                </section>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {places.map((p) => (
                  <PlaceCard
                    key={p.id}
                    place={p}
                    category={resultCategory}
                    add={() => {
                      setMode("create");
                      setDraft({
                        name: p.displayName?.text ?? "",
                        location: p.formattedAddress ?? "",
                        category: resultCategory,
                      });
                      setError("");
                    }}
                  />
                ))}
              </div>
              {searched && !places.length && !busy && (
                <section className="space-y-3 rounded-xl border border-home-line bg-white p-8 text-center">
                  <VendorIcon
                    name="empty"
                    className="mx-auto size-9 text-home-muted"
                  />
                  <h2 className="font-home-display text-2xl">
                    No matching places found
                  </h2>
                  <p className="text-sm text-home-muted">
                    Try another category or location, or add your own contact.
                  </p>
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => open("create", "")}
                  >
                    Add Vendor Manually
                  </button>
                </section>
              )}
              <p className="my-3 text-xs text-home-muted">
                Powered by Google Places
              </p>
            </>
          )}{" "}
          {view === "details" && mode !== "booking" && vendor && (
            <div className="space-y-6">
              <section className="flex flex-col justify-between gap-6 rounded-xl border border-home-line bg-white p-6 lg:flex-row">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2 text-sm">
                    <span className="rounded-md border border-home-line bg-home-paper px-3 py-1">
                      {vendor.category}
                    </span>
                    <span className="rounded-full bg-[#d0e8d9] px-3 py-1">
                      {vendor.archived
                        ? "Archived"
                        : vendor.bookings.length
                          ? "Confirmed Booking"
                          : "Discovery Lead"}
                    </span>
                  </div>
                  <p className="text-home-muted">
                    {[vendor.location, vendor.phone, vendor.email]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-home-muted">Linked Events:</span>
                    {[
                      ...new Set(
                        vendor.bookings.flatMap((b) =>
                          b.events.map((e) => eventName(e.eventId)),
                        ),
                      ),
                    ].map((name) => (
                      <span
                        key={name}
                        className="rounded-full bg-[#d0e8d9] px-3 py-1"
                      >
                        {name}
                      </span>
                    ))}
                    {!vendor.bookings.length && <span>Unlinked</span>}
                  </div>
                  {vendor.notes && (
                    <p className="text-sm text-home-muted">{vendor.notes}</p>
                  )}
                  {access.admin && !vendor.archived && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        className={secondary}
                        onClick={() => open("edit")}
                      >
                        Edit Vendor
                      </button>
                      <button
                        className={secondary}
                        onClick={() => open("booking")}
                      >
                        Create Booking
                      </button>
                    </div>
                  )}
                  {access.admin && vendor.archived && (
                    <button
                      className={secondary}
                      disabled={busy}
                      onClick={() => {
                        const data = new FormData();
                        data.set("operation", "restore");
                        data.set("id", vendor._id);
                        start(async () => {
                          const result = await saveVendor(weddingId, data);
                          if (result) {
                            setError(result);
                            return;
                          }
                          setMode(null);
                          setView(null);
                          setNotice("Vendor restored.");
                          router.refresh();
                        });
                      }}
                    >
                      Restore Vendor
                    </button>
                  )}
                </div>
                {vendor.bookings.length > 0 &&
                  vendor.bookings.every(
                    (b) => b.amount !== null && b.paid !== null,
                  ) && (
                    <div className="min-w-64 space-y-2 rounded-lg border border-home-line bg-home-paper p-4 text-sm tabular-nums">
                      <div className="flex justify-between gap-4">
                        <span>Agreed Amount</span>
                        <strong>
                          {currency(
                            vendor.bookings.reduce(
                              (n, b) => n + (b.amount ?? 0),
                              0,
                            ),
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Paid Offline</span>
                        <strong className="text-home-primary">
                          {currency(
                            vendor.bookings.reduce(
                              (n, b) => n + (b.paid ?? 0),
                              0,
                            ),
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between gap-4 border-t border-home-line pt-2">
                        <span>Outstanding Balance</span>
                        <strong className="text-amber-800">
                          {currency(
                            vendor.bookings.reduce(
                              (n, b) => n + (b.amount ?? 0) - (b.paid ?? 0),
                              0,
                            ),
                          )}
                        </strong>
                      </div>
                      {vendor.bookings.length === 1 && (
                        <button
                          className={primary + " w-full"}
                          onClick={() =>
                            open("services", vendor._id, vendor.bookings[0].id)
                          }
                        >
                          Manage Services & Payments
                        </button>
                      )}
                    </div>
                  )}
              </section>
              <div className="grid gap-6 lg:grid-cols-2">
                <section className="space-y-4 rounded-xl border border-home-line bg-white p-6">
                  <h2 className="font-home-display text-2xl">
                    Bookings & Services
                  </h2>
                  {!vendor.bookings.length && (
                    <p className="text-sm text-home-muted">No bookings yet.</p>
                  )}
                  {vendor.bookings.map((b) => (
                    <article
                      key={b.id}
                      className="space-y-2 rounded-lg border border-home-line bg-home-paper p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h3 className="font-semibold">{b.description}</h3>
                        <span className="text-sm">
                          {b.amount !== null ? currency(b.amount) : ""}
                        </span>
                      </div>
                      <p className="text-sm text-home-muted">
                        {b.events.length > 1
                          ? "Shared package"
                          : "Single-event service"}{" "}
                        · {eventLabel(b)}
                      </p>
                      {b.due && (
                        <p className="text-sm text-home-muted">
                          Payment due: {b.due}
                        </p>
                      )}
                      {(vendor.bookings.length !== 1 ||
                        b.amount === null ||
                        b.paid === null) && (
                        <button
                          className={primary}
                          onClick={() => open("services", vendor._id, b.id)}
                        >
                          Manage Services & Payments
                        </button>
                      )}
                    </article>
                  ))}
                </section>
                <section className="space-y-4 rounded-xl border border-home-line bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-home-display text-2xl">
                      Recent Payment History
                    </h2>
                    {!vendor.archived &&
                      vendor.bookings.length === 1 &&
                      vendor.bookings[0].amount !== null && (
                        <button
                          className={secondary}
                          onClick={() =>
                            open("Payment", vendor._id, vendor.bookings[0].id)
                          }
                        >
                          Record Payment
                        </button>
                      )}
                  </div>
                  {!vendor.bookings.some((b) => b.ledger.length) && (
                    <p className="text-sm text-home-muted">
                      No payment history available.
                    </p>
                  )}
                  {vendor.bookings
                    .flatMap((b) =>
                      b.ledger.map((l) => ({
                        ...l,
                        description: b.description,
                      })),
                    )
                    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                    .map((l) => (
                      <div
                        key={l.id}
                        className="flex justify-between gap-3 border-t border-home-line pt-3 text-sm"
                      >
                        <div>
                          <p className="font-medium">
                            {l.kind} · {l.method}
                          </p>
                          <p className="text-home-muted">
                            {l.date} · {l.description}
                          </p>
                        </div>
                        <strong className="text-home-primary">
                          {currency(l.amount)}
                        </strong>
                      </div>
                    ))}
                </section>
              </div>
              {access.admin && !vendor.archived && (
                <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-white p-5">
                  <div>
                    <h2 className="font-semibold">Admin-Only Vendor Removal</h2>
                    <p className="text-sm text-home-muted">
                      Remove from active planning while preserving financial
                      records.
                    </p>
                  </div>
                  <button
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-800 hover:bg-red-50"
                    onClick={() => open("archive")}
                  >
                    Remove Vendor
                  </button>
                </section>
              )}
            </div>
          )}{" "}
          {mode === "booking" && vendor && (
            <form
              className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(240px,1fr)]"
              onSubmit={(e) => submit(e, "booking")}
            >
              <div className="space-y-5 rounded-xl border border-home-line bg-white p-6">
                <p className="text-xs font-semibold tracking-wider text-home-muted uppercase">
                  Create Booking
                </p>
                <Field label="Vendor">
                  <input
                    className={input}
                    value={vendor.name + " · " + vendor.category}
                    readOnly
                  />
                </Field>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">
                    Booking structure
                  </legend>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {(["shared", "single"] as const).map((kind) => (
                      <label
                        key={kind}
                        className={
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-4 " +
                          (bookingStructure === kind
                            ? "border-home-primary bg-[#d0e8d9]/40"
                            : "border-home-line bg-home-paper")
                        }
                      >
                        <input
                          type="radio"
                          name="structure"
                          checked={bookingStructure === kind}
                          onChange={() => {
                            setBookingStructure(kind);
                            setCoveredEvents([]);
                            setError("");
                          }}
                        />
                        <span>
                          <strong className="block text-sm">
                            {kind === "shared"
                              ? "Shared Package"
                              : "Single-Event Service"}
                          </strong>
                          <span className="text-sm text-home-muted">
                            {kind === "shared"
                              ? "One agreed amount across multiple events, counted once."
                              : "A service for one ceremony only."}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">
                    Covered events
                  </legend>
                  <div className="flex flex-wrap gap-3">
                    {access.events.map((e) => (
                      <label
                        key={e.id}
                        className="flex items-center gap-2 rounded-lg border border-home-line px-3 py-2 text-sm"
                      >
                        <input
                          type={
                            bookingStructure === "shared" ? "checkbox" : "radio"
                          }
                          name="event"
                          value={e.id}
                          checked={coveredEvents.includes(e.id)}
                          onChange={(ev) =>
                            setCoveredEvents(
                              bookingStructure === "single"
                                ? [e.id]
                                : ev.target.checked
                                  ? [...coveredEvents, e.id]
                                  : coveredEvents.filter((id) => id !== e.id),
                            )
                          }
                        />
                        {e.name}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label="Service description">
                  <textarea
                    required
                    name="description"
                    maxLength={2000}
                    className={input}
                  />
                </Field>
                <Field label="Agreed amount (INR ₹)">
                  <input
                    required
                    name="amount"
                    inputMode="decimal"
                    className={input}
                    value={agreedAmount}
                    onChange={(e) => setAgreedAmount(e.target.value)}
                  />
                </Field>
                <Field label="Payment due date">
                  <input name="due" type="date" className={input} />
                </Field>
                {submitButtons("Save Booking")}
              </div>
              <aside className="space-y-3 rounded-xl border border-home-line bg-white p-5">
                <h2 className="font-home-display text-2xl">Booking Summary</h2>
                <p className="text-sm">
                  <strong>Vendor</strong>
                  <br />
                  {vendor.name}
                </p>
                <p className="text-sm">
                  <strong>Structure</strong>
                  <br />
                  {bookingStructure === "shared"
                    ? "Shared Package"
                    : "Single-Event Service"}
                </p>
                <p className="text-sm">
                  <strong>Covered Events</strong>
                  <br />
                  {coveredEvents.map(eventName).join(", ") || "Select events"}
                </p>
                <p className="border-t border-home-line pt-3 text-sm">
                  <strong>Total Agreed</strong>
                  <br />
                  {agreedAmount || "—"}
                </p>
                {bookingStructure === "shared" && (
                  <p className="text-xs text-home-muted">
                    Shared package amounts are counted once in wedding totals.
                  </p>
                )}
              </aside>
            </form>
          )}{" "}
          {view === "services" && booking && vendor && (
            <div className="space-y-6">
              <p className="text-sm font-semibold tracking-wider text-home-muted uppercase">
                {vendor.name} ·{" "}
                {booking.events.length > 1
                  ? "Shared package"
                  : "Single-event service"}
              </p>
              <h2 className="font-home-display text-2xl">
                {booking.description}
              </h2>
              {booking.amount !== null && booking.paid !== null && (
                <section
                  aria-label="Payment balance summary"
                  className="grid gap-4 sm:grid-cols-3"
                >
                  {[
                    ["Agreed Amount", booking.amount, ""],
                    ["Paid Offline", booking.paid, "text-home-primary"],
                    [
                      "Remaining Balance",
                      booking.amount - booking.paid,
                      "text-amber-800",
                    ],
                  ].map(([label, amount, color]) => (
                    <div key={label} className={panel}>
                      <p className="text-sm text-home-muted">{label}</p>
                      <p
                        className={
                          "mt-2 font-home-display text-3xl tabular-nums " +
                          color
                        }
                      >
                        {currency(Number(amount))}
                      </p>
                    </div>
                  ))}
                </section>
              )}
              <section className="space-y-4 rounded-xl border border-home-line bg-white p-6">
                <h3 className="font-home-display text-2xl">
                  Event Service Details
                </h3>
                <p className="text-sm text-home-muted">
                  Arrival time, instructions and status for each authorized
                  event.
                </p>
                {booking.events.map((e) => (
                  <article
                    key={e.eventId}
                    className="flex flex-wrap items-center justify-between gap-3 border-t border-home-line pt-4"
                  >
                    <div>
                      <h4 className="font-semibold">{eventName(e.eventId)}</h4>
                      <p className="text-sm text-home-muted">
                        {e.status} · {e.arrival || "No arrival time"}
                      </p>
                      {e.instructions && (
                        <p className="mt-1 text-sm">{e.instructions}</p>
                      )}
                    </div>
                    {!vendor.archived &&
                      access.events.some(
                        (a) => a.id === e.eventId && a.service,
                      ) && (
                        <button
                          className={secondary}
                          onClick={() =>
                            open("service", vendor._id, booking.id, e.eventId)
                          }
                        >
                          Edit Service
                        </button>
                      )}
                  </article>
                ))}
              </section>
              {booking.amount !== null && (
                <section className="space-y-4 rounded-xl border border-home-line bg-white p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h3 className="font-home-display text-2xl">
                        Offline Payment History & Audit Log
                      </h3>
                      <p className="mt-1 text-sm text-home-muted">
                        Corrections and refunds append new entries. Original
                        records remain in the audit log.
                      </p>
                    </div>
                    {!vendor.archived && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          className={primary}
                          onClick={() =>
                            open("Payment", vendor._id, booking.id)
                          }
                        >
                          Record Payment
                        </button>
                        <button
                          className={secondary}
                          onClick={() =>
                            open("Correction", vendor._id, booking.id)
                          }
                        >
                          Record Correction
                        </button>
                        <button
                          className={secondary}
                          onClick={() => open("Refund", vendor._id, booking.id)}
                        >
                          Record Refund
                        </button>
                      </div>
                    )}
                  </div>
                  {!booking.ledger.length ? (
                    <p className="text-sm text-home-muted">
                      No payments recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-home-paper text-xs text-home-muted uppercase">
                          <tr>
                            {[
                              "Date & Type",
                              "Method & Reference",
                              "Notes / Reason",
                              "Amount",
                            ].map((h) => (
                              <th key={h} className="px-3 py-3">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {booking.ledger.map((l) => (
                            <tr
                              key={l.id}
                              className="border-b border-home-line"
                            >
                              <td className="px-3 py-3">
                                <strong>{l.kind}</strong>
                                <p className="text-home-muted">{l.date}</p>
                              </td>
                              <td className="px-3 py-3">
                                {l.method}
                                <p className="text-home-muted">{l.reference}</p>
                              </td>
                              <td className="px-3 py-3">{l.reason || "—"}</td>
                              <td className="px-3 py-3 text-right font-semibold tabular-nums">
                                {currency(l.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}{" "}
        </Dialog>
      )}
      {mode && mode !== view && mode !== "booking" && (
        <Dialog
          close={close}
          title={
            mode === "created"
              ? "Vendor Saved"
              : mode === "create"
                ? "Add Vendor Manually"
                : mode === "edit"
                  ? "Edit Vendor"
                  : mode === "service"
                    ? "Edit Service Details"
                    : mode === "archive"
                      ? "Remove Vendor"
                      : "Record " + mode
          }
        >
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg bg-red-50 p-3 text-red-900"
            >
              {error}
            </p>
          )}
          {mode === "created" && (
            <div className="space-y-4">
              <p role="status">Vendor saved to this wedding workspace.</p>
              <button
                className={primary}
                onClick={() => open("details", selected)}
              >
                Continue to Vendor Details
              </button>
            </div>
          )}
          {(mode === "create" || mode === "edit") && (
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => submit(e, mode)}
              onChange={(e) => {
                if (mode === "create") checkDuplicate(e.currentTarget);
              }}
            >
              <p className="text-xs font-semibold tracking-wider text-home-muted uppercase sm:col-span-2">
                {mode === "create" ? "Manual Vendor Entry" : "Vendor Profile"}
              </p>
              <p className="text-sm text-home-muted sm:col-span-2">
                {mode === "create"
                  ? "Save a trusted vendor contact to this wedding workspace. Bookings can be created separately."
                  : "Update the vendor's contact information and notes."}
              </p>
              <Field label="Vendor name">
                <input
                  required
                  name="name"
                  maxLength={200}
                  className={input}
                  defaultValue={mode === "edit" ? vendor?.name : draft.name}
                />
              </Field>
              <Field label="Category">
                <select
                  required
                  name="category"
                  className={input}
                  defaultValue={
                    mode === "edit" ? vendor?.category : draft.category
                  }
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <Field label="Phone">
                <input
                  name="phone"
                  maxLength={200}
                  className={input}
                  defaultValue={mode === "edit" ? vendor?.phone : ""}
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  name="email"
                  maxLength={254}
                  className={input}
                  defaultValue={mode === "edit" ? vendor?.email : ""}
                />
              </Field>
              <Field label="Location">
                <input
                  name="location"
                  maxLength={200}
                  className={input}
                  defaultValue={
                    mode === "edit" ? vendor?.location : draft.location
                  }
                />
              </Field>
              <Field label="Notes">
                <textarea
                  name="notes"
                  maxLength={2000}
                  className={input}
                  defaultValue={mode === "edit" ? vendor?.notes : ""}
                />
              </Field>
              {mode === "create" &&
                (duplicateId || error.includes("Confirm duplicate")) && (
                  <div className="space-y-3 rounded-lg border border-amber-300 bg-amber-50 p-3 sm:col-span-2">
                    <p
                      role="status"
                      className="flex items-start gap-2 text-sm text-amber-900"
                    >
                      <VendorIcon name="alert" className="size-5 shrink-0" />A
                      vendor with this name and location may already exist.
                    </p>
                    {duplicateId && (
                      <button
                        type="button"
                        className={secondary}
                        onClick={() => open("details", duplicateId)}
                      >
                        View Existing Vendor
                      </button>
                    )}
                    <Field label="Confirm this is a separate vendor">
                      <input
                        type="checkbox"
                        name="confirmDuplicate"
                        value="1"
                        required
                      />
                    </Field>
                  </div>
                )}
              <div className="sm:col-span-2">
                {submitButtons("Save Vendor")}
              </div>
            </form>
          )}
          {mode === "service" && service && (
            <form className="space-y-3" onSubmit={(e) => submit(e, "service")}>
              <p>{eventName(service.eventId)}</p>
              <Field label="Arrival time">
                <input
                  name="arrival"
                  type="time"
                  defaultValue={service.arrival}
                  className={input}
                />
              </Field>
              <Field label="Status">
                <select
                  name="status"
                  defaultValue={service.status}
                  className={input}
                >
                  {serviceStatuses.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
              <Field label="Instructions">
                <textarea
                  name="instructions"
                  maxLength={2000}
                  defaultValue={service.instructions}
                  className={input}
                />
              </Field>
              {submitButtons("Save Service")}
            </form>
          )}
          {(mode === "Payment" || mode === "Correction" || mode === "Refund") &&
            booking && (
              <form className="space-y-3" onSubmit={(e) => submit(e, mode)}>
                {mode === "Correction" && (
                  <>
                    <p>
                      Enter the corrected amount for the original payment. The
                      original record remains in the audit log.
                    </p>
                    <Field label="Original payment">
                      <select required name="target" className={input}>
                        <option value="">Select payment</option>
                        {booking.ledger
                          .filter((l) => l.kind === "Payment")
                          .map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.date} · {currency(l.amount)}
                            </option>
                          ))}
                      </select>
                    </Field>
                  </>
                )}
                <Field label="Amount (INR)">
                  <input
                    required
                    name="amount"
                    inputMode="decimal"
                    className={input}
                  />
                </Field>
                <Field label="Date">
                  <input
                    required
                    type="date"
                    name="date"
                    defaultValue={today()}
                    className={input}
                  />
                </Field>
                <Field label="Method">
                  <select name="method" className={input}>
                    {["UPI", "Bank Transfer", "Cash", "Cheque", "Other"].map(
                      (m) => (
                        <option key={m}>{m}</option>
                      ),
                    )}
                  </select>
                </Field>
                <Field label="Reference">
                  <input name="reference" maxLength={200} className={input} />
                </Field>
                <Field label="Reason">
                  <textarea
                    name="reason"
                    required={mode !== "Payment"}
                    maxLength={2000}
                    className={input}
                  />
                </Field>
                {submitButtons("Record " + mode)}
              </form>
            )}
          {mode === "archive" && (
            <form onSubmit={(e) => submit(e, "archive")}>
              <p>
                Remove this vendor from active planning? Financial records will
                be retained.
              </p>
              {submitButtons("Confirm Removal")}
            </form>
          )}
        </Dialog>
      )}
    </main>
  );
}

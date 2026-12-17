"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveGuest } from "@/app/guest-actions";
import { primary, secondary } from "@/components/events/styles";
import { Icon, type IconName } from "@/components/homepage/icons";
import { RsvpSummary } from "./rsvp-summary";
import type {
  GuestBoard,
  GuestCeremonyView,
  GuestView,
} from "@/modules/guest/schema";

const field =
  "min-h-11 w-full rounded-lg border border-home-line bg-white px-3 py-2 text-sm";
const panel = "rounded-xl border border-home-line bg-white";
const rowButton = secondary + " min-h-9 whitespace-nowrap px-2.5 py-1.5";
const textButton =
  "min-h-9 cursor-pointer rounded px-2 text-sm font-medium text-home-primary hover:bg-home-paper disabled:opacity-50";
type Modal = {
  kind: "save" | "details" | "ceremonies" | "remove" | "delegate" | "deadline";
  guest?: GuestView;
  id: string;
  request: string;
};
const labels = {
  save: "Add guest",
  details: "Guest Details",
  ceremonies: "Select ceremonies",
  remove: "Remove guest?",
  delegate: "Delegate guest invitations",
  deadline: "RSVP Deadline",
};

function badge(status: string) {
  const color = ["Attending", "Sent"].includes(status)
    ? "bg-emerald-50 text-emerald-800"
    : ["Not Attending", "Failed"].includes(status)
      ? "bg-red-50 text-red-800"
      : ["Maybe", "Pending", "Sending"].includes(status)
        ? "bg-amber-50 text-amber-900"
        : "bg-home-paper text-home-muted";
  return (
    <span
      className={
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium " + color
      }
    >
      {status}
    </span>
  );
}

function rsvpStatus(ceremony: GuestCeremonyView) {
  return ceremony.response ?? (ceremony.invited ? "Pending" : "Not Invited");
}

export function GuestBoardScreen({
  weddingId,
  scopeEvent,
  board,
}: {
  weddingId: string;
  scopeEvent?: string;
  board: GuestBoard;
}) {
  const [tab, setTab] = useState<"directory" | "invitations">("invitations");
  const [eventId, setEventId] = useState(board.events[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [delegateEvent, setDelegateEvent] = useState("");
  const [modal, setModal] = useState<Modal | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const event = board.events.find((item) => item.id === eventId);
  const ceremonyRows = board.guests.flatMap((guest) => {
    const ceremony = guest.ceremonies.find((item) => item.eventId === eventId);
    return ceremony ? [{ guest, ceremony }] : [];
  });
  const ready = ceremonyRows
    .filter(({ ceremony }) =>
      ["Not Sent", "Failed"].includes(ceremony.delivery),
    )
    .map(({ guest }) => guest.id);
  const selectedReady = selected.filter((id) => ready.includes(id));
  const matches = board.guests.filter(
    (guest) =>
      [guest.name, guest.email, guest.phone].some((value) =>
        value.toLowerCase().includes(query.trim().toLowerCase()),
      ) &&
      (!filter ||
        (filter === "unassigned"
          ? !guest.ceremonies.length
          : guest.ceremonies.some((c) => c.eventId === filter))),
  );
  const allResponses = board.guests.flatMap((guest) => guest.ceremonies);
  const admin = board.role === "admin";
  const mayDelegate = board.role !== "operator";
  const blocked = !board.canAdd && !board.canSend && !board.canReadResponses;
  const directoryVisible = board.role !== "operator" || board.canAdd;

  useEffect(() => {
    if (modal && !dialog.current?.open) dialog.current?.showModal();
  }, [modal]);

  function open(kind: Modal["kind"], guest?: GuestView) {
    setError("");
    if (kind === "delegate") setDelegateEvent(eventId);
    setModal({
      kind,
      guest,
      id: guest?.id ?? crypto.randomUUID(),
      request: crypto.randomUUID(),
    });
  }
  function close() {
    dialog.current?.close();
  }
  function run(data: FormData, success: string, inDialog = false) {
    setError("");
    setNotice("");
    start(async () => {
      try {
        const result = await saveGuest(weddingId, scopeEvent, data);
        if (result.error) {
          setError(result.error);
          return;
        }
        if (result.delivery) {
          const { sent, failed, skipped, more } = result.delivery;
          setNotice(
            [
              sent + " sent",
              failed ? failed + " failed" : "",
              skipped ? skipped + " skipped" : "",
            ]
              .filter(Boolean)
              .join(" · ") + (more ? ". Send pending again to continue." : "."),
          );
          setSelected([]);
        } else setNotice(success);
        if (inDialog) close();
        router.refresh();
      } catch {
        setError("Unable to complete this action. Please try again.");
      }
    });
  }
  function send(mode: string, ids: string[] = []) {
    const data = new FormData();
    data.set("operation", "send");
    data.set("event", eventId);
    data.set("mode", mode);
    ids.forEach((id) => data.append("guest", id));
    run(data, "Invitations sent.");
  }

  const overview: [string, number, IconName][] = [
    ["Total Guests", board.guests.length, "people"],
    [
      "Attending",
      allResponses.filter((c) => c.response === "Attending").length,
      "task",
    ],
    [
      "Not Attending",
      allResponses.filter((c) => c.response === "Not Attending").length,
      "close",
    ],
    [
      "Pending RSVP",
      allResponses.filter((c) => rsvpStatus(c) === "Pending").length,
      "clock",
    ],
  ];

  return (
    <section className="mx-auto max-w-[1160px] space-y-5 px-4 py-5 sm:px-6 lg:space-y-6 lg:px-8 lg:py-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="home-eyebrow">People</p>
          <h1 className="mt-1 font-home-display text-[28px] leading-[34px] sm:text-[40px] sm:leading-[46px]">
            Guests &amp; Invitations
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-home-muted">
            {admin && !scopeEvent
              ? "Manage your shared guest directory, assign ceremonies, and send or delegate event invitations."
              : "Manage guests and event invitations for your assigned ceremony."}
          </p>
        </div>
        {tab === "directory" && board.canAdd && (
          <button className={primary} onClick={() => open("save")}>
            <Icon name="personAdd" className="size-4" /> Add Guest
          </button>
        )}
      </header>
      <nav
        aria-label="Guest workspace"
        role="tablist"
        className="flex gap-6 border-b border-home-line"
      >
        {(
          [
            ["directory", "Guest Directory"],
            ["invitations", "Invitations"],
          ] as const
        )
          .filter(([id]) => id !== "directory" || directoryVisible)
          .map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={tab === id}
              aria-controls={"guest-" + id}
              id={"guest-tab-" + id}
              className={
                "flex min-h-12 cursor-pointer items-center gap-2 border-b-2 px-2 text-sm font-medium " +
                (tab === id
                  ? "border-home-primary text-home-primary"
                  : "border-transparent text-home-muted hover:text-home-primary")
              }
              onClick={() => {
                setError("");
                setTab(id);
              }}
            >
              <Icon
                name={id === "directory" ? "people" : "mail"}
                className="size-4"
              />
              {label}
            </button>
          ))}
      </nav>
      {!modal && error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-900"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900"
        >
          {notice}
        </p>
      )}

      {tab === "directory" ? (
        <div
          id="guest-directory"
          role="tabpanel"
          aria-labelledby="guest-tab-directory"
          className="space-y-4 sm:space-y-5"
        >
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {overview
              .filter(
                ([label]) => board.canReadResponses || label === "Total Guests",
              )
              .map(([label, count, icon]) => (
                <div
                  key={label}
                  className={panel + " flex items-center gap-3 p-4"}
                >
                  <span className="rounded-lg bg-[#eaf2eb] p-2 text-home-primary">
                    <Icon name={icon} className="size-4" />
                  </span>
                  <div>
                    <p className="text-xs text-home-muted">{label}</p>
                    <p className="text-2xl font-semibold">{count}</p>
                  </div>
                </div>
              ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(16rem,24rem)_minmax(12rem,16rem)] sm:justify-between sm:rounded-xl sm:border sm:border-home-line sm:bg-white sm:p-4">
            <input
              aria-label="Search guests"
              type="search"
              placeholder="Search by name, email, or mobile…"
              className={field}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <select
              aria-label="Filter by ceremony"
              className={field}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="">All Ceremonies</option>
              {board.events.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
              {!scopeEvent && <option value="unassigned">No ceremonies</option>}
            </select>
          </div>
          {matches.length ? (
            <div className={panel + " overflow-hidden"}>
              <div className="hidden grid-cols-[1.3fr_1.4fr_1fr_1.6fr] gap-4 bg-home-paper px-4 py-3 text-xs font-semibold tracking-wide text-home-muted uppercase xl:grid">
                <span>Name</span>
                <span>Email</span>
                <span>Mobile</span>
                <span>Actions</span>
              </div>
              <ul className="divide-y divide-home-line">
                {matches.map((guest) => (
                  <li
                    key={guest.id}
                    className="grid items-center gap-2 px-4 py-3 xl:grid-cols-[1.3fr_1.4fr_1fr_1.6fr] xl:gap-4"
                  >
                    <strong className="break-words text-sm">
                      {guest.name}
                    </strong>
                    <span className="break-all text-sm text-home-muted">
                      {guest.email}
                    </span>
                    <span className="text-sm text-home-muted">
                      {guest.phone || "—"}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        onClick={() => open("details", guest)}
                        className={rowButton}
                      >
                        Details
                      </button>
                      {admin && (
                        <>
                          <button
                            onClick={() => open("ceremonies", guest)}
                            className={rowButton}
                          >
                            <span className="sm:hidden">Select </span>Ceremonies
                          </button>
                          <button
                            onClick={() => open("save", guest)}
                            className={rowButton}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => open("remove", guest)}
                            aria-label={"Remove " + guest.name}
                            title="Remove guest"
                            className={
                              textButton + " hover:bg-red-50 hover:text-red-800"
                            }
                          >
                            <Icon name="trash" className="size-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className={panel + " space-y-3 p-10 text-center"}>
              <Icon
                name="people"
                className="mx-auto size-8 text-home-primary"
              />
              <h2 className="font-home-display text-3xl">
                {query || filter
                  ? "No matching guests"
                  : "Your guest directory is empty"}
              </h2>
              {query || filter ? (
                <button
                  className={secondary}
                  onClick={() => {
                    setQuery("");
                    setFilter("");
                  }}
                >
                  Clear Filters
                </button>
              ) : (
                <>
                  <p className="text-sm text-home-muted">
                    Add guests before assigning ceremonies or sending
                    invitations.
                  </p>
                  {tab === "directory" && board.canAdd && (
                    <button className={primary} onClick={() => open("save")}>
                      Add Your First Guest
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div
          id="guest-invitations"
          role="tabpanel"
          aria-labelledby="guest-tab-invitations"
          className="space-y-4 sm:space-y-5"
        >
          <aside className="flex gap-3 rounded-lg border border-home-line bg-[#edf4ee] p-4 text-sm">
            <Icon
              name={blocked ? "lock" : "shield"}
              className="mt-0.5 size-5 shrink-0 text-home-primary"
            />
            <div>
              <p className="font-semibold">
                {admin
                  ? "Wedding Admin · All wedding events"
                  : board.role === "manager"
                    ? "Event Manager · Assigned events only"
                    : board.canSend
                      ? "Operator · Invitation permission granted"
                      : "Permission required to send invitations"}
              </p>
              <p className="mt-1 text-home-muted">
                {admin
                  ? "Send invitations directly for any ceremony without creating a task, or delegate invitation sending to an operator."
                  : board.role === "manager"
                    ? "Send and manage invitations for your assigned ceremony."
                    : board.canSend
                      ? "You have permission to send invitations for this ceremony."
                      : "Task assignment alone does not grant invitation-sending permission. Ask your Event Manager or Wedding Admin to grant “Sending guest invitations”."}
              </p>
            </div>
          </aside>
          {!blocked && (
            <>
              <div className={panel + " space-y-4 p-4"}>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <label className="block min-w-52 text-sm font-medium">
                    Select Ceremony
                    <select
                      className={field + " mt-1"}
                      value={eventId}
                      onChange={(e) => {
                        setEventId(e.target.value);
                        setSelected([]);
                        setError("");
                      }}
                    >
                      {!board.events.length && (
                        <option value="">No ceremonies available</option>
                      )}
                      {board.events.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {board.canSend && (
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                      <button
                        className={
                          secondary + " flex-1 whitespace-nowrap sm:flex-none"
                        }
                        disabled={pending || !selectedReady.length}
                        onClick={() => send("selected", selectedReady)}
                      >
                        <Icon name="mail" className="size-4" /> Send Selected (
                        {selectedReady.length})
                      </button>
                      <button
                        className={
                          primary + " flex-1 whitespace-nowrap sm:flex-none"
                        }
                        disabled={pending || !ready.length}
                        onClick={() => send("pending")}
                      >
                        Send Pending
                        <span className="hidden sm:inline"> Invites</span>
                      </button>
                    </div>
                  )}
                </div>
                {mayDelegate && event && (
                  <div className="flex flex-wrap gap-2 border-t border-home-line pt-3">
                    <button
                      className={secondary}
                      onClick={() => open("delegate")}
                    >
                      Delegate Invitation Task
                    </button>
                    <button
                      className={secondary}
                      onClick={() => open("deadline")}
                    >
                      {event.deadline
                        ? "RSVP by " + event.deadline
                        : "Set RSVP Deadline"}
                    </button>
                  </div>
                )}
              </div>
              {board.canReadResponses && board.events.length > 0 && (
                <RsvpSummary
                  board={board}
                  selectedEvent={eventId}
                  selectEvent={(id) => {
                    setEventId(id);
                    setSelected([]);
                    setError("");
                  }}
                />
              )}
              {ceremonyRows.length ? (
                <div className={panel + " overflow-hidden"}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-home-line bg-home-paper px-4 py-3">
                    <h2 className="text-sm font-semibold">
                      {event?.name} Invitations
                    </h2>
                    {board.canSend && ready.length > 0 && (
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          aria-label="Select all pending guests"
                          checked={
                            selectedReady.length === Math.min(50, ready.length)
                          }
                          onChange={(e) =>
                            setSelected(
                              e.target.checked ? ready.slice(0, 50) : [],
                            )
                          }
                        />
                        {ready.length > 50
                          ? "Select first 50 pending"
                          : "Select all pending"}
                      </label>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="text-xs font-semibold tracking-wide text-home-muted uppercase">
                        <tr>
                          <th scope="col" className="px-4 py-2">
                            Guest
                          </th>
                          <th scope="col" className="px-4 py-2">
                            Delivery
                          </th>
                          {board.canReadResponses && (
                            <th scope="col" className="px-4 py-2">
                              RSVP
                            </th>
                          )}
                          <th scope="col" className="px-4 py-2">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-home-line">
                        {ceremonyRows.map(({ guest, ceremony }) => (
                          <tr key={guest.id}>
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {board.canSend && (
                                  <input
                                    type="checkbox"
                                    aria-label={"Select " + guest.name}
                                    disabled={
                                      !ready.includes(guest.id) ||
                                      pending ||
                                      (selectedReady.length >= 50 &&
                                        !selectedReady.includes(guest.id))
                                    }
                                    checked={selectedReady.includes(guest.id)}
                                    onChange={(e) =>
                                      setSelected(
                                        e.target.checked
                                          ? [...selectedReady, guest.id]
                                          : selectedReady.filter(
                                              (id) => id !== guest.id,
                                            ),
                                      )
                                    }
                                  />
                                )}
                                <div className="min-w-0">
                                  <strong className="break-words text-sm">
                                    {guest.name}
                                  </strong>
                                  <p className="break-all text-xs text-home-muted">
                                    {guest.email}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {badge(ceremony.delivery)}
                              {ceremony.sentAt && (
                                <p className="mt-1 text-xs text-home-muted">
                                  {new Intl.DateTimeFormat("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    timeZone: "UTC",
                                  }).format(new Date(ceremony.sentAt))}
                                </p>
                              )}
                            </td>
                            {board.canReadResponses && (
                              <td className="px-4 py-3">
                                {badge(rsvpStatus(ceremony))}
                              </td>
                            )}
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap">
                                {board.canSend && (
                                  <button
                                    disabled={
                                      pending || ceremony.delivery === "Sending"
                                    }
                                    className={textButton}
                                    onClick={() =>
                                      send(
                                        ceremony.delivery === "Sent"
                                          ? "resend"
                                          : "selected",
                                        [guest.id],
                                      )
                                    }
                                  >
                                    {ceremony.delivery === "Sent"
                                      ? "Resend"
                                      : ceremony.delivery === "Failed"
                                        ? "Retry"
                                        : "Send Invite"}
                                  </button>
                                )}
                                {board.canSend &&
                                  board.canReadResponses &&
                                  ceremony.delivery === "Sent" &&
                                  !ceremony.response && (
                                    <button
                                      disabled={pending}
                                      className={textButton}
                                      onClick={() =>
                                        send("reminder", [guest.id])
                                      }
                                    >
                                      Remind
                                    </button>
                                  )}
                                {board.canReadResponses && (
                                  <button
                                    className={textButton}
                                    onClick={() => open("details", guest)}
                                  >
                                    Details
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className={panel + " space-y-2 p-10 text-center"}>
                  <Icon
                    name="mail"
                    className="mx-auto size-8 text-home-primary"
                  />
                  <h2 className="font-home-display text-3xl">
                    {event
                      ? "No guests assigned to this ceremony"
                      : "Create a ceremony first"}
                  </h2>
                  <p className="text-sm text-home-muted">
                    Assign guests to a ceremony before sending its invitations.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="guest-dialog-title"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
        onClose={() => {
          setModal(null);
          setError("");
        }}
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-home-line bg-white text-home-ink shadow-xl backdrop:bg-black/30 sm:inset-0 sm:m-auto sm:max-w-lg sm:rounded-2xl"
      >
        {modal && (
          <div className="space-y-4 p-5 sm:p-6">
            <div className="mx-auto h-1 w-10 rounded-full bg-home-line sm:hidden" />
            <div className="flex items-start justify-between gap-2">
              <h2
                id="guest-dialog-title"
                className="font-home-display text-3xl"
              >
                {modal.kind === "save" && modal.guest
                  ? "Edit guest"
                  : modal.kind === "details"
                    ? modal.guest?.name
                    : labels[modal.kind]}
              </h2>
              <button
                disabled={pending}
                className={textButton}
                onClick={close}
                aria-label="Close dialog"
              >
                <Icon name="close" className="size-5" />
              </button>
            </div>
            {modal.kind === "details" && modal.guest ? (
              <>
                <div className="space-y-1 rounded-lg bg-home-paper p-4">
                  <strong>{modal.guest.name}</strong>
                  <p className="break-all text-sm">{modal.guest.email}</p>
                  {modal.guest.phone && (
                    <p className="text-sm">{modal.guest.phone}</p>
                  )}
                </div>
                <h3 className="text-sm font-semibold">
                  {board.canReadResponses
                    ? "Ceremony-specific RSVP responses"
                    : "Assigned Ceremonies"}
                </h3>
                {modal.guest.ceremonies.length ? (
                  <ul className="space-y-2">
                    {modal.guest.ceremonies.map((c) => (
                      <li
                        key={c.eventId}
                        className="rounded-lg border border-home-line p-3 text-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {
                              board.events.find((item) => item.id === c.eventId)
                                ?.name
                            }
                          </span>
                          {board.canReadResponses && badge(rsvpStatus(c))}
                        </div>
                        {c.note && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-home-muted">
                            {c.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-home-muted">
                    No ceremonies assigned.
                  </p>
                )}
                <button className={secondary} onClick={close}>
                  Close
                </button>
              </>
            ) : (
              <form
                key={modal.request}
                className="space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  data.set("operation", modal.kind);
                  data.set("id", modal.id);
                  data.set("request", modal.request);
                  if (modal.kind === "deadline") data.set("event", eventId);
                  if (modal.kind === "delegate")
                    data.set("event", delegateEvent);
                  run(
                    data,
                    modal.kind === "delegate"
                      ? "Invitation task assigned."
                      : modal.kind === "remove"
                        ? "Guest removed."
                        : "Changes saved.",
                    true,
                  );
                }}
              >
                {modal.kind === "save" && (
                  <>
                    <p className="text-sm text-home-muted">
                      Saving a guest adds them to your directory without
                      automatically sending an invitation.
                    </p>
                    <label className="block text-sm font-medium">
                      Full name
                      <input
                        name="name"
                        required
                        className={field + " mt-1"}
                        defaultValue={modal.guest?.name}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Email address
                      <input
                        name="email"
                        type="email"
                        required
                        className={field + " mt-1"}
                        defaultValue={modal.guest?.email}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Mobile number{" "}
                      <span className="font-normal text-home-muted">
                        (optional)
                      </span>
                      <input
                        name="phone"
                        type="tel"
                        className={field + " mt-1"}
                        defaultValue={modal.guest?.phone}
                      />
                    </label>
                  </>
                )}
                {modal.kind === "ceremonies" && (
                  <p className="text-sm text-home-muted">
                    Choose which ceremonies {modal.guest?.name} is invited to
                    attend. Selecting ceremonies does not send an invitation
                    yet.
                  </p>
                )}
                {(modal.kind === "save" || modal.kind === "ceremonies") && (
                  <fieldset className="space-y-2">
                    <legend className="mb-2 text-sm font-medium">
                      Ceremonies
                    </legend>
                    {board.events.length ? (
                      board.events.map((item) => (
                        <label
                          key={item.id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg border border-home-line px-3 py-2 text-sm"
                        >
                          <input
                            name="event"
                            type="checkbox"
                            value={item.id}
                            disabled={!!scopeEvent}
                            defaultChecked={
                              scopeEvent === item.id ||
                              modal.guest?.ceremonies.some(
                                (c) => c.eventId === item.id,
                              )
                            }
                          />
                          {item.name}
                        </label>
                      ))
                    ) : (
                      <p className="text-sm text-home-muted">
                        No ceremonies have been created.
                      </p>
                    )}
                  </fieldset>
                )}
                {modal.kind === "remove" && (
                  <p className="text-sm text-home-muted">
                    This will remove {modal.guest?.name} from your directory and
                    clear their invited ceremonies and RSVP records.
                  </p>
                )}
                {modal.kind === "deadline" && (
                  <>
                    <label className="block text-sm font-medium">
                      RSVP deadline
                      <input
                        name="deadline"
                        type="date"
                        max={event?.date}
                        defaultValue={event?.deadline}
                        className={field + " mt-1"}
                      />
                    </label>
                    <p className="text-sm text-home-muted">
                      Leave blank to accept RSVPs until the ceremony starts.
                    </p>
                  </>
                )}
                {modal.kind === "delegate" && (
                  <>
                    <p className="text-sm text-home-muted">
                      Assign invitation sending to an active operator for a
                      specific ceremony.
                    </p>
                    <label className="block text-sm font-medium">
                      Ceremony
                      <select
                        value={delegateEvent}
                        onChange={(e) => setDelegateEvent(e.target.value)}
                        className={field + " mt-1"}
                      >
                        {board.events.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-sm font-medium">
                      Task title
                      <input
                        name="title"
                        required
                        defaultValue="Send guest invitations"
                        className={field + " mt-1"}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Assigned operator
                      <select
                        key={delegateEvent}
                        name="operator"
                        required
                        className={field + " mt-1"}
                      >
                        <option value="">Select an operator</option>
                        {(board.operators[delegateEvent] ?? []).map(
                          (operator) => (
                            <option key={operator.id} value={operator.id}>
                              {operator.name} · {operator.email}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    {!board.operators[delegateEvent]?.length && (
                      <p className="text-sm text-home-muted">
                        No active operators for this ceremony.
                      </p>
                    )}
                    <label className="flex items-center gap-2 text-sm">
                      <input name="grant" type="checkbox" defaultChecked />{" "}
                      Grant “Sending guest invitations” permission
                    </label>
                  </>
                )}
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm text-red-900"
                  >
                    {error}
                  </p>
                )}
                <div className="flex justify-end gap-2 border-t border-home-line pt-4">
                  <button
                    type="button"
                    className={secondary}
                    onClick={close}
                    disabled={pending}
                  >
                    Cancel
                  </button>
                  <button
                    className={
                      modal.kind === "remove"
                        ? primary + " bg-red-800 hover:bg-red-900"
                        : primary
                    }
                    disabled={
                      pending ||
                      (modal.kind === "delegate" &&
                        !board.operators[delegateEvent]?.length)
                    }
                  >
                    {pending
                      ? "Saving…"
                      : modal.kind === "remove"
                        ? "Remove Guest"
                        : modal.kind === "delegate"
                          ? "Delegate task"
                          : modal.kind === "save"
                            ? "Save Guest"
                            : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}

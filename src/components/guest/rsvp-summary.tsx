"use client";

import type { GuestBoard } from "@/modules/guest/schema";

export function RsvpSummary({
  board,
  selectedEvent,
  selectEvent,
}: {
  board: GuestBoard;
  selectedEvent: string;
  selectEvent: (id: string) => void;
}) {
  const rows = board.events.map((event) => {
    const invitations = board.guests.flatMap((guest) =>
      guest.ceremonies.filter((item) => item.eventId === event.id),
    );
    return {
      event,
      guests: invitations.length,
      attending: invitations.filter((item) => item.response === "Attending")
        .length,
      notAttending: invitations.filter(
        (item) => item.response === "Not Attending",
      ).length,
      maybe: invitations.filter((item) => item.response === "Maybe").length,
      pending: invitations.filter((item) => item.invited && !item.response)
        .length,
      notInvited: invitations.filter((item) => !item.invited && !item.response)
        .length,
    };
  });
  return (
    <section className="rounded-xl border border-home-line bg-white p-4">
      <h2 className="font-home-display text-2xl">Ceremony RSVP summary</h2>
      <p className="mt-1 text-sm text-home-muted">
        Guest counts are per ceremony. Select a ceremony to view its
        invitations.
      </p>
      <p className="mt-2 text-sm font-semibold text-home-primary">
        Total guests in this workspace: {board.guests.length}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table
          aria-label="Ceremony RSVP summary"
          className="w-full border-collapse text-left text-sm tabular-nums"
        >
          <thead className="bg-home-paper text-home-muted">
            <tr>
              {[
                "Ceremony",
                "Guests",
                "Attending",
                "Not attending",
                "Maybe",
                "Pending RSVP",
                "Not invited",
              ].map((label) => (
                <th
                  key={label}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 font-medium"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-home-line">
            {rows.map((row) => (
              <tr
                key={row.event.id}
                className={selectedEvent === row.event.id ? "bg-[#edf4ee]" : ""}
              >
                <th scope="row" className="px-3 py-2 font-medium">
                  <button
                    type="button"
                    aria-pressed={selectedEvent === row.event.id}
                    className="cursor-pointer text-home-primary underline decoration-1 underline-offset-2"
                    onClick={() => selectEvent(row.event.id)}
                  >
                    {row.event.name}
                  </button>
                </th>
                {[
                  row.guests,
                  row.attending,
                  row.notAttending,
                  row.maybe,
                  row.pending,
                  row.notInvited,
                ].map((count, index) => (
                  <td key={index} className="px-3 py-2">
                    {count}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

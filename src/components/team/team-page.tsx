"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { changeInvitation } from "@/app/partner-invite/actions";
import { saveEvent } from "@/app/weddings/[id]/events/actions";
import { PartnerInvite } from "@/components/wedding/partner-invite";
import { primary, secondary } from "@/components/events/styles";
import { Icon } from "@/components/homepage/icons";
import type { weddingTeam } from "@/modules/team/service";
import { TeamDialog } from "./team-dialog";
import { OperatorsCard } from "./operators-card";

type Data = NonNullable<Awaited<ReturnType<typeof weddingTeam>>>;
const card = "space-y-5 rounded-xl border border-home-line bg-white p-4 sm:p-6";
const managerAllowed = [
  "View assigned event details and schedules",
  "Invite operators and manage their permissions",
  "Create, assign and reassign event tasks",
  "Monitor task progress",
  "Manage event guests and invitations, and view RSVPs",
  "Coordinate event-specific vendor services",
  "Access the assigned event album",
];
const managerRestricted = [
  "Edit or delete event schedules",
  "Invite or replace Event Managers",
  "Change wedding settings or publish the website",
  "Access unrelated events or wedding-wide financials",
  "Delete vendors or change shared package amounts",
];

export function DefaultPermissions({ close }: { close: () => void }) {
  return (
    <TeamDialog title="Event Manager Default Permissions" close={close}>
      <p className="mb-4 text-sm text-home-muted">
        Fixed capabilities apply only to the assigned ceremony.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {[
          ["Included for assigned event", managerAllowed],
          ["Admin only", managerRestricted],
        ].map(([title, items]) => (
          <section
            key={title as string}
            className="rounded-lg border border-home-line bg-home-paper p-4"
          >
            <h3 className="mb-3 font-semibold">{title}</h3>
            <ul className="space-y-2 text-sm">
              {(items as string[]).map((item) => (
                <li key={item} className="flex gap-2">
                  <Icon
                    name={title === "Admin only" ? "lock" : "task"}
                    className="size-4 shrink-0 text-home-primary"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-5 flex justify-end">
        <button className={primary} onClick={close}>
          Done
        </button>
      </div>
    </TeamDialog>
  );
}

export function TeamPage({
  id,
  user,
  data,
}: {
  id: string;
  user: { id: string; email: string };
  data: Data;
}) {
  const [defaults, setDefaults] = useState(false);
  const [confirm, setConfirm] = useState<{
    event: Data["managers"][number];
    action: "remove-manager" | "cancel-manager-invite";
  } | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const creator = data.wedding.creatorId === user.id;
  const activeManagers = data.managers.filter((e) => e.manager).length;
  const pendingManagers = data.managers.filter(
    (e) => e.pending && !e.pending.expired,
  ).length;
  const partnerPending = data.invite?.status === "pending";
  function eventAction(event: Data["managers"][number], action: string) {
    setError("");
    setMessage("");
    const form = new FormData();
    if (action === "invite-manager" && event.pending) {
      form.set("email", event.pending.email);
      form.set("managerName", "");
    }
    start(async () => {
      try {
        const result = await saveEvent(
          id,
          event.id,
          event.version,
          action,
          form,
        );
        if (result) {
          setError(result);
          return;
        }
        setConfirm(null);
        setMessage(
          action === "invite-manager"
            ? "Manager invitation sent."
            : "Manager access updated.",
        );
        router.refresh();
      } catch {
        setError("Unable to update the manager. Please try again.");
      }
    });
  }
  function partnerAction(action: "resend" | "cancel") {
    if (!data.invite) return;
    if (
      action === "cancel" &&
      !window.confirm("Cancel this partner invitation?")
    )
      return;
    setError("");
    setMessage("");
    start(async () => {
      try {
        const result = await changeInvitation(
          id,
          action,
          data.invite!.email,
          data.invite!.revision,
        );
        if (result) {
          setError(result);
          return;
        }
        setMessage(
          action === "resend"
            ? "Partner invitation resent."
            : "Partner invitation cancelled.",
        );
        router.refresh();
      } catch {
        setError("Unable to update the invitation.");
      }
    });
  }
  return (
    <main className="mx-auto max-w-[1200px] space-y-5 px-4 py-6 font-home-body text-home-ink sm:px-8 lg:px-12">
      <header>
        <p className="home-eyebrow">Workspace access</p>
        <h1 className="mt-1 font-home-display text-4xl sm:text-5xl">
          Team &amp; Permissions
        </h1>
        <p className="mt-2 text-sm text-home-muted">
          Manage co-admin access for your partner and coordinate your event
          team.
        </p>
      </header>
      {message && (
        <p role="status" className="rounded-lg bg-home-green-soft p-3 text-sm">
          {message}
        </p>
      )}
      {error && !confirm && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <section className={card} aria-label="Wedding administrators">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold">Wedding Administrators</h2>
            <p className="mt-1 text-sm text-home-muted">
              Couples share equivalent wedding-wide access across events,
              guests, vendors and settings.
            </p>
          </div>
          <span className="rounded-full border border-home-line bg-home-paper px-3 py-1 text-xs">
            {data.admins.length} active · {partnerPending ? 1 : 0} pending
          </span>
        </header>
        <div className="divide-y divide-home-line border-y border-home-line">
          {data.admins.map((admin) => (
            <div
              key={admin.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-home-primary text-sm text-white">
                  {admin.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((n) => n[0])
                    .join("")}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">
                    {admin.name}{" "}
                    {admin.id === user.id && (
                      <span className="rounded-full bg-home-paper px-2 py-0.5 text-xs font-normal">
                        You
                      </span>
                    )}
                  </p>
                  <p className="break-all text-xs text-home-muted">
                    {admin.email}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-home-green-soft px-3 py-1 text-xs text-home-primary">
                Wedding Admin
              </span>
            </div>
          ))}
          {partnerPending && data.invite && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0">
                <p className="break-all font-semibold">
                  {data.invite.email}{" "}
                  <span className="rounded-full bg-home-amber-soft px-2 py-1 text-xs font-normal">
                    Awaiting acceptance
                  </span>
                </p>
                <p className="mt-1 text-xs text-home-muted">
                  Invited as Wedding Admin · Access granted upon acceptance
                </p>
              </div>
              {creator && (
                <div className="flex gap-2">
                  <button
                    className={secondary}
                    disabled={busy}
                    onClick={() => partnerAction("resend")}
                  >
                    Resend
                  </button>
                  <button
                    className={secondary + " text-red-800"}
                    disabled={busy}
                    onClick={() => partnerAction("cancel")}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
          {!data.invite && creator && (
            <div className="py-4">
              <PartnerInvite
                id={id}
                wedding={data.wedding.name}
                detail={data.wedding.date}
                invite={null}
              />
            </div>
          )}
        </div>
      </section>
      <section className={card} aria-label="Event managers">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">Event Managers</h2>
              <span className="rounded-full border border-home-line bg-home-paper px-3 py-1 text-xs">
                {activeManagers} active · {pendingManagers} pending
              </span>
            </div>
            <p className="mt-1 text-sm text-home-muted">
              Managers are invited from Events. Their fixed permissions apply to
              their assigned ceremony.
            </p>
          </div>
          <button className={secondary} onClick={() => setDefaults(true)}>
            Default Permissions
          </button>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-home-paper text-xs uppercase text-home-muted">
              <tr>
                {["Event", "Member", "Status", "Actions"].map((v) => (
                  <th key={v} className="px-3 py-3 font-medium">
                    {v}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.managers.map((event) => (
                <tr key={event.id} className="border-b border-home-line">
                  <td className="px-3 py-4 font-semibold">{event.name}</td>
                  <td className="px-3 py-4">
                    {event.manager ? (
                      <>
                        <span>{event.manager.name}</span>
                        <span className="block text-xs text-home-muted">
                          {event.manager.email}
                        </span>
                      </>
                    ) : event.pending ? (
                      <span className="break-all">{event.pending.email}</span>
                    ) : (
                      <span className="text-home-muted">
                        No Event Manager assigned
                      </span>
                    )}
                    {event.manager && event.pending && (
                      <span className="mt-1 block text-xs text-home-muted">
                        Pending: {event.pending.email}
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-4">
                    {event.manager
                      ? "Active"
                      : event.pending
                        ? event.pending.expired
                          ? "Expired"
                          : "Pending"
                        : "Unassigned"}
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex flex-wrap gap-2">
                      {event.pending && (
                        <>
                          <button
                            className={secondary}
                            disabled={busy}
                            onClick={() => eventAction(event, "invite-manager")}
                          >
                            Resend
                          </button>
                          <button
                            className={secondary + " text-red-800"}
                            disabled={busy}
                            onClick={() => {
                              setError("");
                              setConfirm({
                                event,
                                action: "cancel-manager-invite",
                              });
                            }}
                          >
                            Cancel invite
                          </button>
                        </>
                      )}
                      {event.manager && (
                        <button
                          className={secondary + " text-red-800"}
                          disabled={busy}
                          onClick={() => {
                            setError("");
                            setConfirm({ event, action: "remove-manager" });
                          }}
                        >
                          Remove
                        </button>
                      )}
                      {!event.manager && !event.pending && (
                        <Link
                          className="text-home-primary underline"
                          href={
                            "/weddings/" +
                            id +
                            "/events?event=" +
                            event.id +
                            "&manager=1"
                          }
                        >
                          Invite in Events
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!data.managers.length && (
            <p className="py-5 text-sm text-home-muted">
              Create a ceremony in Events to appoint a manager.
            </p>
          )}
        </div>
      </section>
      <OperatorsCard events={data.events} operators={data.operators} />
      <Link href={"/weddings/" + id + "/tasks"} className={secondary}>
        Manage operators in Tasks
      </Link>
      {defaults && <DefaultPermissions close={() => setDefaults(false)} />}
      {confirm && (
        <TeamDialog
          title="Confirm manager access change"
          close={() => setConfirm(null)}
        >
          <p>
            {confirm.action === "remove-manager"
              ? "Remove the manager and any pending invitation for "
              : "Cancel the pending invitation for "}
            {confirm.event.name}?
          </p>
          {error && (
            <p role="alert" className="mt-3 text-red-800">
              {error}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button
              className={secondary}
              disabled={busy}
              onClick={() => setConfirm(null)}
            >
              Cancel
            </button>
            <button
              className={secondary + " text-red-800"}
              disabled={busy}
              onClick={() => eventAction(confirm.event, confirm.action)}
            >
              Confirm
            </button>
          </div>
        </TeamDialog>
      )}
    </main>
  );
}

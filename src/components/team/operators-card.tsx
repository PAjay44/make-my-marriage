"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveTask } from "@/app/task-actions";
import { permissions } from "@/modules/task/schema";
import { secondary } from "@/components/events/styles";
import type { teamOperators } from "@/modules/task/service";
import { TeamDialog } from "./team-dialog";

type Directory = Awaited<ReturnType<typeof teamOperators>>;
type Operator = Directory["operators"][number];
export function OperatorsCard({ events, operators }: Directory) {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<Operator | null>(null);
  const [revoke, setRevoke] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const visible = operators.filter((o) => !filter || o.eventId === filter);
  const active = operators.filter((o) => o.status === "Active").length;
  function change(
    operator: Operator,
    operation: "permission" | "revoke",
    permission?: string,
    granted?: boolean,
  ) {
    const form = new FormData();
    form.set("section", "operators");
    form.set("operation", operation);
    form.set("event", operator.eventId);
    form.set("id", operator.id);
    if (permission) {
      form.set("permission", permission);
      form.set("granted", granted ? "1" : "0");
    }
    setError("");
    setNotice("");
    start(async () => {
      try {
        const message = await saveTask(form);
        if (message) {
          setError(message);
          return;
        }
        if (operation === "revoke") {
          setSelected(null);
          setRevoke(false);
        } else if (selected && permission)
          setSelected({
            ...selected,
            permissions: granted
              ? [
                  ...selected.permissions,
                  permission as keyof typeof permissions,
                ]
              : selected.permissions.filter((p) => p !== permission),
          });
        setNotice(
          operation === "revoke" ? "Access revoked." : "Permissions updated.",
        );
        router.refresh();
      } catch {
        setError("Unable to update access. Please try again.");
      }
    });
  }
  return (
    <section
      className="space-y-5 rounded-xl border border-home-line bg-white p-4 sm:p-6"
      aria-label="Operators and permissions"
    >
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-home-body text-xl font-semibold">Operators</h2>
          <span className="rounded-full border border-home-line bg-home-paper px-3 py-1 text-xs text-home-muted">
            {active} active ·{" "}
            {operators.filter((o) => o.status === "Pending").length} pending
          </span>
        </div>
        <p className="mt-1 text-sm text-home-muted">
          Operators are invited from Tasks. They see their assigned tasks by
          default, and receive specialized permissions only when granted.
        </p>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-home-line bg-home-paper p-3">
        <label className="flex items-center gap-2 text-sm">
          Filter by event:
          <select
            className="rounded-md border border-home-line bg-white px-3 py-2"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <span className="text-xs text-home-muted">
          Pending invitations have no operational access.
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[580px] text-left text-sm">
          <thead className="bg-home-paper text-xs uppercase text-home-muted">
            <tr>
              {[
                "Operator",
                "Assigned event",
                "Status",
                "Permissions",
                "Actions",
              ].map((v) => (
                <th key={v} className="px-3 py-3 font-medium">
                  {v}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((o) => (
              <tr key={o.id} className="border-b border-home-line">
                <td className="px-3 py-4">
                  <strong>{o.name}</strong>
                  <span className="block break-all text-xs text-home-muted">
                    {o.email}
                  </span>
                </td>
                <td className="px-3 py-4">
                  {events.find((e) => e.id === o.eventId)?.name}
                </td>
                <td className="px-3 py-4">{o.status}</td>
                <td className="px-3 py-4">
                  {o.status === "Active"
                    ? o.permissions.length + " granted"
                    : "No access"}
                </td>
                <td className="px-3 py-4">
                  <button
                    className={secondary}
                    onClick={() => {
                      setSelected(o);
                      setRevoke(false);
                      setError("");
                      setNotice("");
                    }}
                  >
                    {o.status === "Active"
                      ? "Manage permissions"
                      : "View invitation"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visible.length && (
          <p className="py-6 text-center text-sm text-home-muted">
            No operators for this event yet. Invite them from Tasks.
          </p>
        )}
      </div>
      {selected && (
        <TeamDialog
          title={revoke ? "Revoke operator access?" : "Operator permissions"}
          close={() => setSelected(null)}
        >
          <div className="space-y-4">
            <p>
              <strong>{selected.name}</strong> ·{" "}
              {events.find((e) => e.id === selected.eventId)?.name}
            </p>
            {revoke ? (
              <p>
                Access will be removed and assigned tasks will be unassigned.
              </p>
            ) : selected.status === "Active" ? (
              <>
                <p className="text-sm text-home-muted">
                  Assigned task updates are included. Grant each additional
                  capability separately.
                </p>
                {Object.entries(permissions).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 rounded-lg border border-home-line p-3 text-sm"
                  >
                    <input
                      type="checkbox"
                      disabled={busy}
                      checked={selected.permissions.some((p) => p === key)}
                      onChange={(e) =>
                        change(selected, "permission", key, e.target.checked)
                      }
                    />
                    {label}
                  </label>
                ))}
              </>
            ) : (
              <p className="text-sm text-home-muted">
                {selected.status}. This invitation grants no access until
                accepted.
              </p>
            )}
            {error && (
              <p role="alert" className="text-red-800">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="text-home-primary">
                {notice}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              {revoke ? (
                <>
                  <button
                    className={secondary}
                    disabled={busy}
                    onClick={() => setRevoke(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className={secondary + " text-red-800"}
                    disabled={busy}
                    onClick={() => change(selected, "revoke")}
                  >
                    Confirm revoke
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={secondary + " text-red-800"}
                    disabled={busy}
                    onClick={() => setRevoke(true)}
                  >
                    {selected.status === "Active"
                      ? "Revoke access"
                      : "Cancel invitation"}
                  </button>
                  <button
                    className={secondary}
                    disabled={busy}
                    onClick={() => setSelected(null)}
                  >
                    Done
                  </button>
                </>
              )}
            </div>
          </div>
        </TeamDialog>
      )}
    </section>
  );
}

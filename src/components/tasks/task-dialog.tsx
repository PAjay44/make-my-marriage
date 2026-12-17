"use client";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import { saveTask } from "@/app/task-actions";
import { primary, secondary } from "@/components/events/styles";
import { Icon } from "@/components/homepage/icons";
import {
  priorities,
  permissions,
  type TaskView,
  type OperatorView,
} from "@/modules/task/schema";
import type { TaskProps } from "./task-screen";

export type Mode = "create" | "assign" | "operators";
const input =
  "mt-1 block min-h-11 w-full rounded-lg border border-home-line bg-white px-3 text-base font-normal";
export function TaskDialog({
  mode,
  task,
  events,
  operators,
  initialEvent,
  close,
  showOperators,
}: {
  mode: Mode;
  task?: TaskView;
  events: TaskProps["events"];
  operators: OperatorView[];
  initialEvent: string;
  close: () => void;
  showOperators: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const request = useRef<string | null>(null);
  const [event, setEvent] = useState(
    task?.eventId || initialEvent || events[0]?.id || "",
  );
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, start] = useTransition();
  const scoped = operators.filter((o) => o.eventId === event);
  const eligible = scoped.filter((o) => o.active);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  function submit(operation: string, data: FormData, operator?: string) {
    setError("");
    setNotice("");
    if (!event) {
      setError("Choose a wedding event.");
      return;
    }
    data.set("operation", operation);
    data.set("event", event);
    data.set("version", String(task?.version ?? 0));
    if (mode === "operators") data.set("section", "operators");
    if (operation === "create") request.current ??= crypto.randomUUID();
    data.set("id", operator ?? task?.id ?? request.current ?? "");
    start(async () => {
      try {
        const message = await saveTask(data);
        if (message) {
          setError(message);
          router.refresh();
          return;
        }
        router.refresh();
        if (mode !== "operators") {
          close();
          return;
        }
        if (operation === "invite")
          setNotice("Invitation sent. Access stays pending until accepted.");
      } catch {
        setError("Connection interrupted. Please try again.");
      }
    });
  }
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submit(
      mode === "operators" ? "invite" : mode,
      new FormData(e.currentTarget),
    );
  }
  function operatorOptions() {
    return (
      <select
        key={event}
        name="operator"
        defaultValue={task?.operator ?? ""}
        className={input}
      >
        <option value="">Leave unassigned for now</option>
        {eligible.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    );
  }
  const title = {
    create: "Create task",
    assign: "Assign or reassign operator",
    operators: "Operators & Permissions",
  }[mode];
  return (
    <dialog
      ref={ref}
      onClose={close}
      onCancel={(e) => {
        if (busy) e.preventDefault();
      }}
      aria-labelledby="task-dialog-title"
      className={
        "fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-home-line bg-white p-5 font-home-body text-home-ink shadow-xl backdrop:bg-black/40 sm:inset-0 sm:m-auto sm:rounded-2xl sm:p-7 " +
        (mode === "operators" ? "sm:max-w-[560px]" : "sm:max-w-lg")
      }
    >
      <div
        aria-hidden="true"
        className="mx-auto mb-3 h-1 w-10 rounded-full bg-home-line sm:hidden"
      />
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <p
            className={
              mode === "operators"
                ? "home-eyebrow"
                : "home-eyebrow hidden sm:block"
            }
          >
            {mode === "operators"
              ? "Event operators & permissions"
              : mode === "assign"
                ? "Event-scoped delegation"
                : "Event task"}
          </p>
          <h2
            id="task-dialog-title"
            className={
              "mt-1 font-home-display " +
              (mode === "operators"
                ? "text-3xl"
                : "text-2xl sm:text-[32px]/[38px]")
            }
          >
            {mode === "assign" ? (
              <>
                <span className="sm:hidden">Assign or reassign</span>
                <span className="hidden sm:inline">{title}</span>
              </>
            ) : (
              title
            )}
          </h2>
          {mode === "create" && (
            <p className="mt-1 hidden text-[13px] text-home-muted sm:block">
              Every task belongs to a wedding event. Only active operators for
              that event can be assigned.
            </p>
          )}
          {mode === "assign" && (
            <p className="mt-1 text-[13px] text-home-muted">
              Eligible active operators for “{task?.title}” (
              {events.find((e) => e.id === event)?.name}).
            </p>
          )}
        </div>
        <button
          disabled={busy}
          className="grid size-10 shrink-0 place-items-center rounded hover:bg-home-paper"
          aria-label="Close dialog"
          onClick={close}
        >
          <Icon name="close" />
        </button>
      </header>
      {error && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-lg bg-home-green-soft p-3 text-sm text-home-primary"
        >
          {notice}
        </p>
      )}
      <form onSubmit={onSubmit}>
        <fieldset disabled={busy} className="grid gap-4">
          {(mode === "create" || mode === "operators") && (
            <label className="text-sm font-medium">
              Wedding event
              <select
                required
                value={event}
                onChange={(e) => {
                  setEvent(e.target.value);
                  setNotice("");
                  setError("");
                }}
                className={input}
              >
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {mode === "create" && (
            <>
              <label className="text-sm font-medium">
                Task title
                <input
                  className={input}
                  placeholder="e.g. Confirm stage lighting & soundcheck"
                  name="title"
                  maxLength={200}
                  required
                />
              </label>
              <label className="text-sm font-medium">
                Description (optional)
                <textarea
                  className={input + " py-2"}
                  rows={2}
                  placeholder="Add setup notes, venue gate, or vendor contact details..."
                  name="description"
                  maxLength={2000}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="min-w-0 text-sm font-medium">
                  <span className="sm:hidden">Due (optional)</span>
                  <span className="hidden sm:inline">
                    Due date &amp; time (optional)
                  </span>
                  <input className={input} type="datetime-local" name="due" />
                </label>
                <label className="text-sm font-medium">
                  Priority
                  <select
                    name="priority"
                    defaultValue="Medium"
                    className={input}
                  >
                    {priorities.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="text-sm font-medium">
                Assign operator (optional · active for event){operatorOptions()}
              </label>
            </>
          )}
          {mode === "assign" && (
            <>
              <div
                className="grid gap-2"
                role="group"
                aria-label="Eligible operators"
              >
                {!eligible.length ? (
                  <p className="rounded-lg border border-home-line bg-home-paper p-4 text-center text-[13px] text-home-muted">
                    No active operators have accepted an invitation for{" "}
                    {events.find((e) => e.id === event)?.name} yet.
                  </p>
                ) : (
                  eligible.map((o) => (
                    <label
                      key={o.id}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-home-line bg-home-paper px-4 py-3 has-checked:border-home-primary has-checked:bg-[#d0e8d9]/25"
                    >
                      <span className="min-w-0">
                        <span className="block break-words text-sm font-semibold">
                          {o.name}
                        </span>
                        <span className="block break-all text-[13px] text-home-muted">
                          {o.email}
                        </span>
                      </span>
                      <input
                        type="radio"
                        name="operator"
                        value={o.id}
                        defaultChecked={o.id === task?.operator}
                        required
                        className="size-4 shrink-0 accent-home-primary"
                      />
                    </label>
                  ))
                )}
              </div>
              <div className="hidden items-start gap-2 rounded-lg border border-home-line bg-home-paper p-3 text-[13px] text-home-muted sm:flex">
                <Icon
                  name="shield"
                  className="size-4 shrink-0 text-home-primary"
                />
                <p>
                  Task assignment does not grant Guest, RSVP, Vendor, Payment,
                  or Photo Album permissions.
                </p>
              </div>
              {/* Hidden with the Operators & Permissions entry point. */}
              <button
                type="button"
                className={secondary + " hidden!"}
                onClick={showOperators}
              >
                Invite operator via email
              </button>
            </>
          )}
          {mode === "operators" && (
            <>
              <p className="text-sm text-home-muted">
                Operators must sign in and accept before gaining access.
                Specialized permissions are granted separately.
              </p>
              <label className="text-sm font-medium">
                Invite operator via email
                <input
                  key={event}
                  type="email"
                  name="email"
                  className={input}
                  required
                />
              </label>
              <button className={primary + " justify-self-start"}>
                {busy ? "Saving…" : "Send Email Invite"}
              </button>
            </>
          )}
          {mode !== "operators" && (
            <footer className="flex flex-col gap-2 sm:mt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                className={secondary + " max-sm:hidden!"}
                onClick={close}
              >
                Cancel
              </button>
              <button
                className={primary}
                disabled={mode === "assign" && !eligible.length}
              >
                {busy
                  ? "Saving…"
                  : mode === "create"
                    ? "Create task"
                    : "Save assignment"}
              </button>
            </footer>
          )}
        </fieldset>
      </form>
      {mode === "operators" && (
        <section className="mt-5 space-y-3" aria-label="Event operators">
          {scoped.length === 0 ? (
            <p className="text-sm text-home-muted">
              No operators for this event yet.
            </p>
          ) : (
            scoped.map((o) => (
              <article
                key={o.id}
                className="space-y-3 rounded-xl border border-home-line bg-home-paper p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold">{o.name}</p>
                    {o.name !== o.email && (
                      <p className="break-all text-xs text-home-muted">
                        {o.email}
                      </p>
                    )}
                  </div>
                  <span
                    className={
                      "rounded-full px-2 py-1 text-xs " +
                      (o.active ? "bg-home-green-soft" : "bg-home-amber-soft")
                    }
                  >
                    {o.active ? "Active" : "Pending"}
                  </span>
                </div>
                {o.active ? (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(permissions).map(([id, label]) => {
                      const granted = o.permissions.some((p) => p === id);
                      return (
                        <button
                          type="button"
                          aria-pressed={granted}
                          className={
                            "rounded-full border px-3 py-1 text-xs " +
                            (granted
                              ? "border-home-primary bg-home-green-soft"
                              : "border-home-line bg-white")
                          }
                          disabled={busy}
                          key={id}
                          onClick={() => {
                            const data = new FormData();
                            data.set("permission", id);
                            data.set("granted", granted ? "0" : "1");
                            submit("permission", data, o.id);
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-home-muted">
                    Access stays pending until accepted.
                  </p>
                )}
                <button
                  type="button"
                  disabled={busy}
                  className="text-sm text-red-800 underline"
                  onClick={() => submit("revoke", new FormData(), o.id)}
                >
                  {o.active ? "Revoke access" : "Cancel invitation"}
                </button>
              </article>
            ))
          )}
          <div className="flex justify-end">
            <button className={secondary} disabled={busy} onClick={close}>
              Done
            </button>
          </div>
        </section>
      )}
    </dialog>
  );
}

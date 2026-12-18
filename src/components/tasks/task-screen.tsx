"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveTask } from "@/app/task-actions";
import { useRef, useState } from "react";
import { Icon } from "@/components/homepage/icons";
import { ManagerSignOut } from "@/components/events/manager-sign-out";
import { primary, secondary } from "@/components/events/styles";
import {
  permissions,
  taskStatuses,
  type OperatorView,
  type TaskView,
} from "@/modules/task/schema";
import { TaskDialog, type Mode } from "./task-dialog";
const statusColors = {
  Completed: "bg-home-green-soft text-home-primary",
  "In Progress": "bg-home-amber-soft text-home-amber",
  "To Do": "bg-[#e8e2d8] text-home-muted",
};
const priorityColors = {
  High: "bg-[#fbf1f0] text-[#5c1b1b]",
  Medium: "bg-home-amber-soft text-home-amber",
  Low: "bg-[#e8e2d8] text-home-muted",
};
function displayDue(due: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(due + "Z"));
}
export type TaskProps = {
  role: "admin" | "manager" | "operator";
  events: { id: string; name: string }[];
  tasks: TaskView[];
  operators: OperatorView[];
  initialEvent?: string;
  eventsHref: string;
};
export function TaskScreen({
  role,
  events,
  tasks,
  operators,
  initialEvent,
  eventsHref,
}: TaskProps) {
  const [query, setQuery] = useState("");
  const [event, setEvent] = useState(
    events.some((e) => e.id === initialEvent) ? initialEvent! : "",
  );
  const [status, setStatus] = useState("");
  const [dialog, setDialog] = useState<{ mode: Mode; id?: string } | null>(
    null,
  );
  const router = useRouter();
  const [pending, setPending] = useState("");
  const [error, setError] = useState("");
  const request = useRef(false);
  const personal = role === "operator";
  const operatorById = new Map(operators.map((o) => [o.id, o]));
  const search = query.trim().toLowerCase();
  const filtered = tasks.filter(
    (task) =>
      (!event || task.eventId === event) &&
      (!status || task.status === status) &&
      (task.title.toLowerCase().includes(search) ||
        !!operatorById.get(task.operator)?.name.toLowerCase().includes(search)),
  );
  const counts = [
    ["Total Tasks", tasks.length],
    ["Unassigned", tasks.filter((t) => !t.operator).length],
    ["In Progress", tasks.filter((t) => t.status === "In Progress").length],
    ["Completed", tasks.filter((t) => t.status === "Completed").length],
  ];
  const hasFilters = !!(query || event || status);
  const open = (mode: Mode, id?: string) => setDialog({ mode, id });
  async function update(task: TaskView, action: "status" | "delete") {
    if (
      request.current ||
      (action === "delete" && !window.confirm("Delete “" + task.title + "”?"))
    )
      return;
    request.current = true;
    setPending(task.id);
    setError("");
    const data = new FormData();
    data.set("id", task.id);
    data.set("event", task.eventId);
    data.set("version", String(task.version));
    data.set(
      "operation",
      action === "status" && personal ? "operator-status" : action,
    );
    if (action === "status")
      data.set(
        "status",
        taskStatuses[
          (taskStatuses.indexOf(task.status) + 1) % taskStatuses.length
        ],
      );
    try {
      const message = await saveTask(data);
      if (message) setError(message);
      router.refresh();
    } catch {
      setError("Connection interrupted. Please try again.");
    } finally {
      request.current = false;
      setPending("");
    }
  }
  return (
    <div className="min-h-dvh bg-home-surface font-home-body text-home-ink">
      {role !== "admin" && (
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-home-line bg-white px-5 sm:px-8">
          <Link className="font-home-display text-2xl" href="/weddings">
            Make My Marriage
          </Link>
          <div className="flex items-center gap-5 text-sm">
            <Link href={eventsHref}>My workspace</Link>
            <ManagerSignOut />
          </div>
        </header>
      )}
      <main className="mx-auto flex w-full max-w-[1160px] flex-col gap-5 px-4 py-5 sm:gap-6 sm:px-8 sm:py-7">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="home-eyebrow">
              {personal
                ? "Operator workspace"
                : role === "manager"
                  ? "Event-scoped execution"
                  : "Wedding-wide execution"}
            </p>
            <h1 className="mt-1 font-home-display text-[32px]/[38px] sm:text-[40px]/[46px]">
              {personal ? "My Assigned Tasks" : "Event Tasks"}
            </h1>
            <p className="mt-1 text-sm text-home-muted">
              {personal
                ? "Update the status of your assigned tasks. An admin or manager can reopen completed tasks."
                : role === "manager"
                  ? "Manage tasks and delegate work for your assigned ceremony."
                  : "Create ceremony-specific tasks and monitor progress across all wedding events."}
            </p>
          </div>
          {!personal && (
            <div className="flex flex-wrap gap-2">
              {/* Hidden until the Operators & Permissions design is ready. */}
              <button
                disabled={!events.length}
                className={secondary + " hidden!"}
                onClick={() => open("operators")}
              >
                <Icon name="people" className="mr-2 size-4" />
                Operators &amp; Permissions
              </button>
              <button
                disabled={!events.length}
                className={primary}
                onClick={() => open("create")}
              >
                <Icon name="task" className="size-4" />
                Create Task
              </button>
            </div>
          )}
        </header>
        {role !== "admin" && events.length > 0 && (
          <div className="rounded-xl border border-home-line bg-home-paper p-4 text-sm">
            <strong>
              {personal ? "Your assigned events" : "Assigned event"}
            </strong>
            <ul className="mt-2 space-y-2">
              {events.map((e) => {
                const member = operators.find((o) => o.eventId === e.id);
                return (
                  <li key={e.id}>
                    {e.name}
                    <Link
                      href={"/event-guests/" + e.id}
                      className="ml-2 font-medium text-home-primary underline"
                    >
                      Guests &amp; Invitations
                    </Link>
                    {(!personal ||
                      member?.permissions.some(
                        (p) => p === "vendors" || p === "payments",
                      )) && (
                      <Link
                        href={"/managed-events/" + e.id + "/vendors"}
                        className="ml-2 font-medium text-home-primary underline"
                      >
                        Vendors &amp; Payments
                      </Link>
                    )}
                    {personal && (
                      <span className="ml-2 text-home-muted">
                        {member?.permissions.length
                          ? member.permissions
                              .map((p) => permissions[p])
                              .join(" · ")
                          : "Task updates only"}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </p>
        )}
        {tasks.length > 0 && (
          <>
            <section
              aria-label="Task summary"
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
            >
              {counts
                .filter(([label]) => !personal || label !== "Unassigned")
                .map(([label, count]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-home-line bg-white p-4"
                  >
                    <p className="text-xs font-medium text-home-muted sm:text-sm">
                      {label}
                    </p>
                    <p className="mt-1 font-home-display text-3xl">{count}</p>
                  </div>
                ))}
            </section>
            <div className="flex flex-wrap gap-2.5">
              <input
                type="search"
                aria-label="Search tasks"
                placeholder="Search tasks or operators"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-h-11 w-full min-w-0 rounded-lg border border-home-line bg-white px-3 text-sm sm:w-auto sm:flex-1"
              />
              {role !== "manager" && events.length > 0 && (
                <select
                  aria-label="Filter by event"
                  className={secondary + " max-w-full"}
                  value={event}
                  onChange={(e) => setEvent(e.target.value)}
                >
                  <option value="">All Ceremonies</option>
                  {events.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                      <Link
                        href={"/event-guests/" + e.id}
                        className="ml-2 font-medium text-home-primary underline"
                      >
                        Guests &amp; Invitations
                      </Link>
                    </option>
                  ))}
                </select>
              )}
              <select
                aria-label="Filter by status"
                className={secondary + " hidden sm:inline-flex"}
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                {taskStatuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </>
        )}
        {!filtered.length ? (
          <section className="rounded-2xl border border-home-line bg-white px-5 py-10 text-center sm:p-12">
            <span className="mx-auto grid size-12 place-items-center rounded-xl bg-home-green-soft text-home-primary">
              <Icon name="task" />
            </span>
            <h2 className="my-3 font-home-display text-3xl">
              {tasks.length
                ? "No matching tasks"
                : personal
                  ? "No assigned tasks yet"
                  : "No event tasks created yet"}
            </h2>
            <p className="mb-5 text-sm text-home-muted">
              {tasks.length
                ? "Clear your search or switch event and status filters."
                : personal
                  ? "Tasks appear here when your event manager assigns them to you."
                  : "Create ceremony tasks and delegate them to active operators."}
            </p>
            {hasFilters && tasks.length > 0 ? (
              <button
                className={secondary}
                onClick={() => {
                  setQuery("");
                  setEvent("");
                  setStatus("");
                }}
              >
                Reset filters
              </button>
            ) : (
              !personal &&
              (events.length ? (
                <button className={primary} onClick={() => open("create")}>
                  Create your first task
                </button>
              ) : (
                <Link className={primary} href={eventsHref}>
                  Open Events
                </Link>
              ))
            )}
          </section>
        ) : (
          <div className="overflow-hidden sm:rounded-2xl sm:border sm:border-home-line sm:bg-white">
            <div
              aria-hidden="true"
              className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_6.5rem_9.5rem] gap-3 border-b border-home-line bg-home-paper px-4 py-3 text-[11px] font-semibold tracking-wide text-home-muted uppercase sm:grid"
            >
              <span>Task</span>
              <span>Event</span>
              <span>Assigned operator</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            <ul
              aria-label="Tasks"
              className="grid gap-3 sm:gap-0 sm:divide-y sm:divide-home-line"
            >
              {filtered.map((task) => {
                const op = operatorById.get(task.operator);
                const eventName = events.find(
                  (e) => e.id === task.eventId,
                )?.name;
                const due = task.due ? displayDue(task.due) : "";
                const locked = personal && task.status === "Completed";
                const statusBadge =
                  "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium " +
                  statusColors[task.status];
                const statusControl = locked ? (
                  <span
                    className={statusBadge}
                    title="Only admins or managers can reopen completed tasks"
                  >
                    <Icon name="lock" className="size-3" />
                    {task.status}
                  </span>
                ) : (
                  <button
                    type="button"
                    className={
                      statusBadge +
                      " focus-visible:outline-2 focus-visible:outline-home-primary"
                    }
                    disabled={pending === task.id}
                    aria-label={
                      task.status + " — update status for " + task.title
                    }
                    onClick={() => update(task, "status")}
                  >
                    {task.status}
                  </button>
                );
                const assign = (
                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-home-line bg-white px-3 py-1.5 text-xs font-medium hover:bg-home-paper"
                    onClick={() => open("assign", task.id)}
                  >
                    {op ? "Reassign" : "Assign Operator"}
                  </button>
                );
                return (
                  <li
                    key={task.id}
                    className="rounded-2xl border border-home-line bg-white p-4 sm:rounded-none sm:border-0 sm:hover:bg-home-paper"
                  >
                    <div className="flex flex-col gap-2.5 sm:hidden">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words text-xs text-home-muted">
                            {eventName}
                            {due && " · " + due}
                          </p>
                          <h2 className="mt-0.5 break-words text-sm font-semibold">
                            {task.title}
                          </h2>
                        </div>
                        {statusControl}
                      </div>
                      <div className="flex items-center justify-between gap-2 border-t border-home-line pt-2">
                        <span className="min-w-0 truncate text-[13px] text-home-muted">
                          {op?.name ?? "Unassigned"} · {task.priority}
                        </span>
                        {personal ? (
                          <span className="text-xs text-home-muted">
                            {locked ? "Admin/Manager to reopen" : "Tap status"}
                          </span>
                        ) : (
                          assign
                        )}
                      </div>
                    </div>
                    <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_6.5rem_9.5rem] items-center gap-3 sm:grid">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words text-sm font-semibold">
                            {task.title}
                          </h2>
                          <span
                            className={
                              "rounded-full px-2 py-0.5 text-xs " +
                              priorityColors[task.priority]
                            }
                          >
                            {task.priority}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13px] text-home-muted">
                          {due ? "Due " + due : "No due date"}
                        </p>
                      </div>
                      <span className="w-fit max-w-full break-words rounded-md border border-home-line bg-home-paper px-2.5 py-1 text-xs">
                        {eventName}
                      </span>
                      <span className="break-words text-[13px]">
                        {op?.name ?? "Unassigned"}
                      </span>
                      <div>{statusControl}</div>
                      <div className="flex items-center justify-end gap-1.5 text-right text-[13px] text-home-muted">
                        {personal ? (
                          locked ? (
                            "Admin/Manager to reopen"
                          ) : (
                            "Click status to update"
                          )
                        ) : (
                          <>
                            {assign}
                            <button
                              type="button"
                              aria-label={"Delete " + task.title}
                              className="grid size-8 shrink-0 place-items-center rounded-lg hover:bg-red-50 hover:text-red-800"
                              disabled={pending === task.id}
                              onClick={() => update(task, "delete")}
                            >
                              <Icon name="trash" className="size-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        {dialog && (
          <TaskDialog
            key={dialog.mode + (dialog.id ?? "")}
            mode={dialog.mode}

            task={tasks.find((t) => t.id === dialog.id)}
            events={events}
            operators={operators}
            initialEvent={
              dialog.mode === "operators"
                ? (tasks.find((t) => t.id === dialog.id)?.eventId ?? event)
                : event
            }
            close={() => setDialog(null)}
            showOperators={() => open("operators", dialog.id)}
          />
        )}
      </main>
    </div>
  );
}

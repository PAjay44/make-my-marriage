import { hasOperatorWorkspace } from "@/modules/task/service";
import { assignedEvents } from "@/modules/events/service";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/modules/auth/identity";
import { myWorkspaces } from "@/modules/wedding/service";
import { teamWorkspaces } from "@/modules/workspace-access/service";

export default async function Workspaces() {
  const user = await requireUser();
  const weddings = await myWorkspaces(user.id);
  const assigned = await assignedEvents(user.id);
  const operator = await hasOperatorWorkspace(user.id);
  const team = await teamWorkspaces(user.id);
  if (!weddings.length && team.size === 1)
    redirect("/team-workspace/" + [...team.keys()][0]);
  if (!assigned.length && !weddings.length) redirect("/weddings/new");
  if (!operator && !assigned.length && weddings.length === 1)
    redirect("/weddings/" + weddings[0]._id);
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-home-display text-5xl">Your workspaces</h1>

      {operator && (
        <Link href="/my-tasks" className="block py-2 underline">
          My assigned tasks
        </Link>
      )}
      {(team.size > 1 || (team.size > 0 && weddings.length > 0)) && (
        <section className="my-6 space-y-2">
          <h2 className="font-home-display text-2xl">Team workspaces</h2>
          {[...team.keys()].map((id) => (
            <Link
              key={id}
              href={"/team-workspace/" + id}
              className="block rounded-lg border border-home-line bg-white p-4"
            >
              Open {team.get(id)?.role} workspace
            </Link>
          ))}
        </section>
      )}
      <ul className="my-6 grid gap-3">
        {weddings.map((w) => (
          <li key={w._id}>
            <Link
              href={"/weddings/" + w._id}
              className="group flex flex-wrap items-center justify-between gap-4 rounded-lg border border-home-line bg-white p-5 hover:border-home-primary focus-visible:outline-home-primary"
            >
              <div className="min-w-0">
                <h2 className="break-words font-home-display text-3xl">
                  {w.brideName} &amp; {w.groomName}
                </h2>
                <p className="mt-1 text-sm text-home-muted">
                  {new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "long",
                    timeZone: "UTC",
                  }).format(new Date(w.weddingDate))}{" "}
                  · {w.location}
                </p>
              </div>
              <span className="rounded bg-home-primary px-4 py-2.5 text-sm font-medium text-white group-hover:bg-home-primary-hover">
                Open dashboard →
              </span>
            </Link>
            <Link
              className="inline-block px-1 py-2 text-sm underline"
              href={"/weddings/" + w._id + "/edit"}
            >
              Edit wedding
            </Link>
          </li>
        ))}
      </ul>

      {assigned.length > 0 && team.size === 0 && (
        <section>
          <h2 className="font-home-display text-2xl">Events you manage</h2>
          {assigned.map((e) => (
            <Link
              key={e._id}
              href={"/managed-events/" + e._id}
              className="block py-2 underline"
            >
              {e.name}
            </Link>
          ))}
        </section>
      )}
      {!team.size && !weddings.some((w) => w.createdByUserId === user.id) && (
        <Link
          className="inline-block rounded bg-home-primary px-5 py-3 text-white"
          href="/weddings/new"
        >
          Create Wedding
        </Link>
      )}
    </main>
  );
}

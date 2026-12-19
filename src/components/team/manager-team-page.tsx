"use client";
import { useState } from "react";
import Link from "next/link";
import { secondary } from "@/components/events/styles";
import { OperatorsCard } from "./operators-card";
import { DefaultPermissions } from "./team-page";
import type { teamOperators } from "@/modules/task/service";

export function ManagerTeamPage({
  eventId,
  data,
}: {
  eventId: string;
  data: Awaited<ReturnType<typeof teamOperators>>;
}) {
  const [defaults, setDefaults] = useState(false);
  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 py-6 font-home-body text-home-ink sm:px-8">
      <Link
        href={"/managed-events/" + eventId}
        className="text-sm text-home-primary underline"
      >
        Back to ceremony
      </Link>
      <header>
        <p className="home-eyebrow">Workspace access</p>
        <h1 className="font-home-display text-4xl">Team &amp; Permissions</h1>
      </header>
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-home-line bg-home-paper p-4">
        <div>
          <h2 className="font-semibold">
            Event Manager · {data.events[0]?.name}
          </h2>
          <p className="text-sm text-home-muted">
            Your view includes operators for this assigned ceremony only.
          </p>
        </div>
        <button className={secondary} onClick={() => setDefaults(true)}>
          View My Default Access
        </button>
      </section>
      <OperatorsCard {...data} />
      <Link
        className={secondary}
        href={"/managed-events/" + eventId + "/tasks"}
      >
        Manage operators in Tasks
      </Link>
      {defaults && <DefaultPermissions close={() => setDefaults(false)} />}
    </main>
  );
}

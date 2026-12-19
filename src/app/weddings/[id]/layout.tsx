import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { myWorkspaces, openWorkspace } from "@/modules/wedding/service";
import { DashboardShell } from "@/components/wedding/dashboard-shell";
import type { ReactNode } from "react";
export default function Layout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p>Loading workspace…</p>}>
      <Frame params={params}>{children}</Frame>
    </Suspense>
  );
}
async function Frame({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const wedding = await openWorkspace(user.id, id);
  if (!wedding) notFound();
  const choices = (await myWorkspaces(user.id)).map((w) => ({
    id: w._id,
    name: w.brideName + " & " + w.groomName,
  }));
  const name = wedding.brideName + " & " + wedding.groomName;
  return (
    <DashboardShell
      key={id}
      weddingName={name}
      id={id}
      choices={choices}
      userName={user.name}
      email={user.email}
    >
      {children}
    </DashboardShell>
  );
}

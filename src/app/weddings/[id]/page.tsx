import { dashboardInvite } from "@/modules/partner-invitation/service";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { myWorkspaces, openWorkspace } from "@/modules/wedding/service";
import { DashboardShell } from "@/components/wedding/dashboard-shell";
import { EmptyDashboard } from "@/components/wedding/empty-dashboard";
export const metadata = { title: "Wedding dashboard | Make My Marriage" };
export default function Workspace(props: PageProps<"/weddings/[id]">) {
  return (
    <Suspense fallback={<p>Loading your dashboard…</p>}>
      <Overview {...props} />
    </Suspense>
  );
}
async function Overview({ params }: PageProps<"/weddings/[id]">) {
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
      <EmptyDashboard
        wedding={wedding}
        invite={await dashboardInvite(user.id, id)}
      />
    </DashboardShell>
  );
}

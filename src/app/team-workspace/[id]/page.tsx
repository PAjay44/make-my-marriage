import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { teamWorkspace } from "@/modules/team-workspace/service";
import { TeamWorkspace } from "@/components/team/workspace";
import { workspaceSections } from "@/components/team/workspace-navigation";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ section?: string }>;
};

export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading workspace.</p>}>
      <Workspace {...props} />
    </Suspense>
  );
}

async function Workspace({ params, searchParams }: Props) {
  const [user, { id }, query] = await Promise.all([
    requireUser(),
    params,
    searchParams,
  ]);
  const section =
    workspaceSections.find((item) => item.key === query.section)?.key ??
    "dashboard";
  const data = await teamWorkspace(
    user.id,
    id,
    section === "dashboard" || section === "photos",
  );
  if (!data) notFound();
  return (
    <TeamWorkspace id={id} userName={user.name} section={section} data={data} />
  );
}

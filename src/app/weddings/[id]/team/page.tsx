import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { weddingTeam } from "@/modules/team/service";
import { TeamPage } from "@/components/team/team-page";

export const metadata = { title: "Team & Permissions | Make My Marriage" };
export default function Page(props: PageProps<"/weddings/[id]/team">) {
  return (
    <Suspense fallback={<p className="p-6">Loading team permissions.</p>}>
      <Directory {...props} />
    </Suspense>
  );
}
async function Directory({ params }: PageProps<"/weddings/[id]/team">) {
  const user = await requireUser();
  const { id } = await params;
  const data = await weddingTeam(user.id, id);
  if (!data) notFound();
  return (
    <TeamPage id={id} user={{ id: user.id, email: user.email }} data={data} />
  );
}

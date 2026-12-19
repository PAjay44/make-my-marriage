import { notFound } from "next/navigation";
import { SetupForm } from "@/components/wedding/setup-form";
import { requireUser } from "@/modules/auth/identity";
import { openWorkspace } from "@/modules/wedding/service";
import { weddingSchema } from "@/modules/wedding/schema";
export const metadata = { title: "Edit wedding | Make My Marriage" };
export default async function EditWeddingPage({
  params,
}: PageProps<"/weddings/[id]/edit">) {
  const user = await requireUser();
  const { id } = await params;
  const wedding = await openWorkspace(user.id, id);
  if (!wedding) notFound();
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <SetupForm
        editing={{
          id,
          version: wedding.version ?? 0,
          details: weddingSchema.parse(wedding),
        }}
      />
    </main>
  );
}

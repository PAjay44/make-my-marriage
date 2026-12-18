import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/modules/auth/identity";
import { vendorBoard, VendorError } from "@/modules/vendor/service";
import { VendorScreen } from "@/components/vendor/vendor-screen";

export const metadata = { title: "Vendors & Payments | Make My Marriage" };
type Props = { params: Promise<{ id: string }> };
export default function Page(props: Props) {
  return (
    <Suspense fallback={<p className="p-6">Loading vendors.</p>}>
      <Vendors {...props} />
    </Suspense>
  );
}
async function Vendors({ params }: Props) {
  const [{ id }, user] = await Promise.all([params, requireUser()]);
  const board = await vendorBoard(user.id, id).catch((error: unknown) => {
    if (error instanceof VendorError) notFound();
    throw error;
  });
  return <VendorScreen weddingId={id} board={board} />;
}

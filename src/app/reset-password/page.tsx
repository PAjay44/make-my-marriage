import { Suspense } from "react";
import { AccountScreen } from "@/components/account/account-screen";
import { RecoveryForm } from "@/components/account/recovery-form";

export const metadata = {
  title: "Reset password | Make My Marriage",
  referrer: "no-referrer" as const,
};

export default function ResetPasswordPage(props: PageProps<"/reset-password">) {
  return (
    <AccountScreen>
      <Suspense fallback={<p>Loading password reset…</p>}>
        <ResetContent {...props} />
      </Suspense>
    </AccountScreen>
  );
}
async function ResetContent({ searchParams }: PageProps<"/reset-password">) {
  const { token, error } = await searchParams;
  const resetToken = !error && typeof token === "string" ? token : "";
  return <RecoveryForm key={resetToken} token={resetToken} />;
}

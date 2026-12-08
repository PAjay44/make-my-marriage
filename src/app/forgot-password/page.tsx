import { AccountScreen } from "@/components/account/account-screen";
import { RecoveryForm } from "@/components/account/recovery-form";

export const metadata = { title: "Forgot password | Make My Marriage" };

export default function ForgotPasswordPage() {
  return (
    <AccountScreen>
      <RecoveryForm />
    </AccountScreen>
  );
}

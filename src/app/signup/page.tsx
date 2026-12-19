import { Suspense } from "react";
import { AccountScreen } from "@/components/account/account-screen";

export const metadata = { title: "Create account | Make My Marriage" };

export default function SignupPage() {
  return (
    <Suspense fallback={<p>Loading signup.</p>}>
      <AccountScreen signup />
    </Suspense>
  );
}

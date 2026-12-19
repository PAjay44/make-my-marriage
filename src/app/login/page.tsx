import { AccountScreen } from "@/components/account/account-screen";
import { Suspense } from "react";

export const metadata = { title: "Sign in | Make My Marriage" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <Suspense fallback={<p>Loading sign in…</p>}>
      <LoginContent {...props} />
    </Suspense>
  );
}

async function LoginContent({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  return (
    <AccountScreen
      signup={false}
      notice={
        params.error
          ? "Your verification link is invalid or expired. Sign in to request a new link."
          : params.verified === "1"
            ? "Email verification complete. Sign in to continue."
            : undefined
      }
    />
  );
}

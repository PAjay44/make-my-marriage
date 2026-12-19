import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { signedInUser } from "@/modules/auth/identity";
import {
  acceptOperator,
  operatorInvitation,
  TaskError,
} from "@/modules/task/service";
import { ManagerSignOut } from "@/components/events/manager-sign-out";
import { primary, secondary } from "@/components/events/styles";
export const metadata = {
  title: "Operator invitation | Make My Marriage",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page(props: PageProps<"/operator-invite/[token]">) {
  return (
    <Suspense fallback={<p>Loading invitation…</p>}>
      <Invitation {...props} />
    </Suspense>
  );
}
async function Invitation({
  params,
  searchParams,
}: PageProps<"/operator-invite/[token]">) {
  await connection();
  const { token } = await params;
  const [invite, user] = await Promise.all([
    operatorInvitation(token),
    signedInUser(),
  ]);
  const error = (await searchParams).error === "1";
  async function accept() {
    "use server";
    const actor = await signedInUser();
    if (!actor) redirect("/login?operatorInvite=" + encodeURIComponent(token));
    try {
      await acceptOperator(actor, token);
    } catch (e) {
      if (!(e instanceof TaskError)) throw e;
      redirect("/operator-invite/" + encodeURIComponent(token) + "?error=1");
    }
    redirect("/weddings");
  }
  const query = "?operatorInvite=" + token;
  return (
    <main className="grid min-h-dvh place-items-center bg-home-surface p-4 font-home-body text-home-ink">
      <section className="w-full max-w-[560px] space-y-5 rounded-2xl border border-home-line bg-white p-6 sm:p-8">
        <p className="home-eyebrow">Event operator invitation</p>
        <h1 className="font-home-display text-4xl">
          {invite
            ? "Help with " + invite.event
            : "This invitation is no longer active."}
        </h1>
        {invite ? (
          <>
            <p className="break-words text-home-muted">
              Accept with <strong>{invite.email}</strong> to update tasks
              assigned to you for this ceremony.
            </p>
            {error && (
              <p role="alert" className="text-red-800">
                Unable to accept. Check that the invitation is active and
                matches your account.
              </p>
            )}
            {!user ? (
              <div className="flex flex-wrap gap-2">
                <Link className={primary} href={"/login" + query}>
                  Sign in to accept
                </Link>
                <Link className={secondary} href={"/signup" + query}>
                  Create account
                </Link>
              </div>
            ) : user.email.toLowerCase() !== invite.email ? (
              <ManagerSignOut returnTo={"/login" + query} />
            ) : (
              <form action={accept}>
                <button className={primary}>Accept operator invitation</button>
              </form>
            )}
          </>
        ) : (
          <>
            <p>
              Ask your event manager for a fresh invitation, or open your tasks
              if you already joined.
            </p>
            <Link className={primary} href="/my-tasks">
              Open My Tasks
            </Link>
          </>
        )}
      </section>
    </main>
  );
}

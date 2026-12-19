import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { signedInUser } from "@/modules/auth/identity";
import {
  joinEvent,
  managerInvitation,
  EventError,
} from "@/modules/events/service";
import { ManagerSignOut } from "@/components/events/manager-sign-out";
export const metadata = {
  title: "Event manager invitation | Make My Marriage",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page(props: PageProps<"/event-invite/[token]">) {
  return (
    <Suspense fallback={<p>Loading invitation…</p>}>
      <Invitation {...props} />
    </Suspense>
  );
}
async function Invitation({
  params,
  searchParams,
}: PageProps<"/event-invite/[token]">) {
  await connection();
  const { token } = await params;
  const invite = await managerInvitation(token);
  const user = await signedInUser();
  const error = (await searchParams).error;
  async function accept() {
    "use server";
    const actor = await signedInUser();
    if (!actor) redirect("/login?eventInvite=" + encodeURIComponent(token));
    let id: string;
    try {
      id = await joinEvent(actor, token);
    } catch (e) {
      if (!(e instanceof EventError)) throw e;
      redirect("/event-invite/" + token + "?error=1");
    }
    redirect("/managed-events/" + id);
  }
  return (
    <main className="grid min-h-dvh place-items-center bg-home-surface px-4 font-home-body text-home-ink">
      <section className="w-full max-w-lg space-y-4 rounded-2xl border border-home-line bg-white p-7">
        <p className="home-eyebrow">Event manager invitation</p>
        <h1 className="font-home-display text-4xl">
          {invite
            ? "Manage " + invite.name
            : "This invitation is no longer available."}
        </h1>
        {invite ? (
          <>
            <p className="break-words">
              Accept with <strong>{invite.email}</strong> to join this ceremony
              as its event manager.
            </p>
            {error && (
              <p role="alert">
                Please check the invitation and your signed-in account.
              </p>
            )}
            {!user ? (
              <div className="flex gap-4">
                <Link
                  href={"/login?eventInvite=" + token}
                  className="underline"
                >
                  Sign in to accept
                </Link>
                <Link
                  className="underline"
                  href={"/signup?eventInvite=" + token}
                >
                  Create account
                </Link>
              </div>
            ) : user.email.toLowerCase() !== invite.email ? (
              <ManagerSignOut token={token} />
            ) : (
              <form action={accept}>
                <button className="rounded-lg bg-home-primary px-5 py-3 text-white">
                  Accept event invitation
                </button>
              </form>
            )}
          </>
        ) : (
          <>
            <p>
              Ask the wedding admin for a fresh invitation, or open your
              workspace if you have already joined.
            </p>
            <Link href="/weddings" className="underline">
              Open my workspace
            </Link>
          </>
        )}
      </section>
    </main>
  );
}

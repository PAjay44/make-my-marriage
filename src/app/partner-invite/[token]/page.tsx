import {
  InvitationIcon,
  CoupleCard,
  InvitationDetails,
  invitePrimary,
  inviteSecondary,
} from "@/components/wedding/invitation-details";
import Link from "next/link";
import { Suspense } from "react";
import { signedInUser } from "@/modules/auth/identity";
import { previewInvite } from "@/modules/partner-invitation/service";
import { BrandMark, Icon } from "@/components/homepage/icons";
import { PartnerResponse } from "@/components/wedding/partner-response";
export const metadata = {
  title: "Partner invitation | Make My Marriage",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function Page(props: PageProps<"/partner-invite/[token]">) {
  return (
    <Suspense fallback={<p>Loading invitation…</p>}>
      <Invitation {...props} />
    </Suspense>
  );
}
async function Invitation({ params }: PageProps<"/partner-invite/[token]">) {
  const { token } = await params;
  const user = await signedInUser();
  const row = await previewInvite(token, user?.id);
  const wrong = !!user && user.email.toLowerCase() !== row?.email;
  const joined = row?.status === "joined";
  const title = !row
    ? "This invitation is no longer active."
    : joined
      ? "Welcome to " + row.wedding + "."
      : !user
        ? "Sign in to accept your invitation."
        : wrong
          ? "Switch to your invited email."
          : "Join " + row.wedding + "’s wedding.";
  const ready = !!row && !!user && !wrong && !joined;
  const label = !row
    ? "Invitation unavailable"
    : joined
      ? "Workspace joined"
      : !user
        ? "Verification required"
        : wrong
          ? "Different account signed in"
          : "Invited by " + row.inviter;
  return (
    <main className="flex min-h-dvh flex-col bg-home-surface font-home-body text-home-ink">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-home-line bg-white px-4 sm:h-16 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-home-display text-xl sm:text-2xl"
        >
          <BrandMark className="size-7 text-home-primary" />
          Make My Marriage
        </Link>
        {user && (
          <span
            title={user.email}
            className="flex min-w-0 items-center gap-2 rounded-full border border-home-line bg-home-paper px-3 py-1 text-[13px] text-home-muted"
          >
            <span className="size-2 shrink-0 rounded-full bg-[#2d5a3f]" />
            <span className="truncate">{user.email}</span>
          </span>
        )}
      </header>
      <div className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6 sm:py-12">
        <section className="flex w-full max-w-[560px] flex-col gap-4 rounded-2xl border border-home-line bg-white p-5 sm:gap-6 sm:p-8 sm:shadow-[0_18px_48px_-12px_rgba(41,43,41,.08)]">
          <div className="flex items-center justify-between">
            <InvitationIcon
              name={
                !row ? "calendar" : joined ? "task" : !user ? "lock" : "people"
              }
              tone={
                !row ? "error" : joined ? "success" : wrong ? "amber" : "sage"
              }
            />
            {ready && (
              <span className="rounded-full bg-[#d0e8d9] px-2.5 py-1 text-xs font-medium">
                Partner Invitation
              </span>
            )}
          </div>
          <div>
            <p className="text-[11px]/[14px] font-semibold tracking-[.8px] text-home-muted uppercase">
              {label}
            </p>
            <h1 className="mt-1.5 font-home-display text-[28px]/[34px] tracking-[-.3px] sm:text-[40px]/[46px]">
              {title}
            </h1>
            <p className="mt-2 break-words text-[13px]/5 text-home-muted sm:text-[15px]/6">
              {!row ? (
                "This partner invitation has expired or was cancelled. Ask your wedding admin to send a fresh invitation from the dashboard."
              ) : joined ? (
                "You now share full Wedding Admin access with " +
                row.inviter +
                "."
              ) : !user ? (
                <>
                  {row.inviter} invited <strong>{row.email}</strong> to
                  co-manage {row.wedding}. Sign in or create an account with
                  this email address to join.
                </>
              ) : wrong ? (
                <>
                  This invitation was sent to <strong>{row.email}</strong>.
                  You’re currently signed in as <strong>{user.email}</strong>.
                </>
              ) : (
                row.inviter +
                " has invited you to co-manage your wedding workspace together with shared Wedding Admin access."
              )}
            </p>
          </div>
          {!row ? (
            <Link href="/" className={inviteSecondary}>
              Return to Make My Marriage
            </Link>
          ) : joined ? (
            <>
              <div className="hidden sm:block">
                <CoupleCard
                  names={row.inviter + " & " + user!.name}
                  detail="Co-administrators"
                  badge="Active"
                />
              </div>
              <Link href={"/weddings/" + row._id} className={invitePrimary}>
                Open wedding dashboard →
              </Link>
            </>
          ) : !user ? (
            <>
              <div className="hidden sm:block">
                <InvitationDetails rows={[["Invited email", row.email]]} />
              </div>
              <div className="grid gap-2">
                <Link href={"/login?invite=" + token} className={invitePrimary}>
                  Sign in to accept
                </Link>
                <Link
                  href={"/signup?invite=" + token}
                  className={inviteSecondary + " break-all"}
                >
                  Create account
                  <span className="hidden sm:contents"> with {row.email}</span>
                </Link>
              </div>
            </>
          ) : (
            <>
              {wrong ? (
                <div className="hidden sm:block">
                  <InvitationDetails
                    rows={[
                      ["Current account", user.email],
                      ["Required account", row.email],
                    ]}
                  />
                </div>
              ) : (
                <>
                  <CoupleCard
                    names={row.wedding}
                    detail={row.detail}
                    badge="Wedding Admin"
                  />
                  <div className="rounded-xl border border-home-line bg-home-paper p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold">
                      <Icon
                        name="shield"
                        className="size-5 text-home-primary"
                      />
                      What you’ll be able to manage together
                    </p>
                    <p className="mt-1 text-[13px]/5 text-home-muted">
                      Full co-admin access across ceremonies and events, guest
                      directory, tasks, vendors, expenses, wedding settings and
                      team permissions.
                    </p>
                  </div>
                </>
              )}
              <PartnerResponse token={token} switchAccount={wrong} />
            </>
          )}
        </section>
      </div>
    </main>
  );
}

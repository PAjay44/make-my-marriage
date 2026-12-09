"use client";
import { useRef, useState, useTransition } from "react";
import {
  InvitationIcon,
  CoupleCard,
  InvitationDetails,
  invitePrimary,
  inviteSecondary,
} from "./invitation-details";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/homepage/icons";
import { changeInvitation } from "@/app/partner-invite/actions";
import { emailError } from "@/modules/auth/validation";

export type PartnerStatus = {
  email: string;
  status: "pending" | "joined";
  revision: string;
} | null;
export function PartnerInvite({
  id,
  wedding,
  detail,
  invite,
}: {
  id: string;
  wedding: string;
  detail: string;
  invite: PartnerStatus;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, start] = useTransition();
  const router = useRouter();
  const pending = invite?.status === "pending";
  async function submit(action: "send" | "resend" | "cancel") {
    setError("");
    if (action === "send") {
      const message = emailError(email);
      if (message) {
        setInvalid(message);
        return;
      }
    }
    start(async () => {
      try {
        const message = await changeInvitation(
          id,
          action,
          email,
          invite?.revision ?? "",
        );
        if (message) setError(message);
        else if (action === "cancel") dialog.current?.close();
        else {
          setEmail(action === "resend" ? invite!.email : email.trim());
          setSent(true);
        }
        router.refresh();
      } catch {
        setError("Connection interrupted. Refresh to check your invitation.");
      }
    });
  }
  return (
    <div className="min-w-0 flex-1">
      <div className="flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">
              {invite?.status === "joined"
                ? "Your partner has joined"
                : pending
                  ? "Partner invitation pending"
                  : "02 — Invite your partner"}
            </h3>
            {invite && (
              <span
                className={
                  "rounded-full px-2.5 py-0.5 text-xs " +
                  (pending
                    ? "bg-home-amber-soft text-home-amber"
                    : "bg-home-green-soft text-home-primary")
                }
              >
                {pending ? "Awaiting acceptance" : "Wedding Admin"}
              </span>
            )}
          </div>
          <p className="mt-1 break-words text-[13px] leading-5 text-home-muted">
            {invite
              ? pending
                ? "Sent to " + invite.email
                : invite.email + " · Full workspace access"
              : "Send a co-admin invitation so your partner can help manage the wedding."}
          </p>
        </div>
        {invite?.status !== "joined" && (
          <button
            className="shrink-0 py-1 text-sm font-medium text-home-primary hover:underline"
            onClick={() => {
              setSent(false);
              setError("");
              setInvalid("");
              dialog.current?.showModal();
            }}
          >
            {pending ? "Manage invitation" : "Invite partner →"}
          </button>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-labelledby="partner-title"
        className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[calc(100dvh-3rem)] w-full max-w-none overflow-y-auto rounded-t-[20px] border border-home-line bg-white px-5 pt-3 pb-7 font-home-body text-home-ink shadow-[0_18px_48px_-12px_rgba(41,43,41,.14)] backdrop:bg-[#292b29]/40 sm:inset-0 sm:m-auto sm:w-[520px] sm:max-w-[calc(100%-3rem)] sm:rounded-2xl sm:p-7"
      >
        <div className="flex flex-col gap-4 sm:gap-5">
          <span
            aria-hidden="true"
            className="mx-auto h-1 w-10 rounded-full bg-home-line sm:hidden"
          />
          <div className="flex items-start justify-between">
            <InvitationIcon
              name={sent ? "mail" : pending ? "clock" : "personAdd"}
              tone={sent ? "success" : pending ? "amber" : "sage"}
            />
            <button
              aria-label="Close invitation"
              onClick={() => dialog.current?.close()}
              className="grid size-11 place-items-center rounded-md text-home-muted hover:bg-home-paper sm:size-9"
            >
              <Icon name="close" />
            </button>
          </div>
          <div>
            <h2
              id="partner-title"
              className="font-home-display text-[24px]/[30px] tracking-[-.2px] sm:text-[32px]/[38px]"
            >
              {sent
                ? "Invitation requested."
                : pending
                  ? "Manage partner invitation"
                  : "Plan your wedding together."}
            </h2>
            <p className="mt-1.5 text-[13px]/5 text-home-muted sm:text-[15px]/6">
              {sent ? (
                <>
                  We’ve sent a secure partner invitation to{" "}
                  <strong className="break-all">{email}</strong>. They can join
                  once they accept with their verified account.
                </>
              ) : pending ? (
                "Only one active partner invitation can be open at a time for this wedding workspace."
              ) : (
                "Invite your partner to share the planning, decisions and every little detail of your wedding."
              )}
            </p>
          </div>
          {!sent && !pending && <CoupleCard names={wedding} detail={detail} />}
          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-[#fbf1f0] px-4 py-3 text-sm text-[#932d2d]"
            >
              {error}
            </p>
          )}
          {sent ? (
            <>
              <InvitationDetails
                rows={[
                  ["Membership status", "Awaiting acceptance"],
                  ["Access upon joining", "Wedding Admin (co-admin)"],
                ]}
              />
              <button
                className={invitePrimary + " sm:self-end"}
                onClick={() => dialog.current?.close()}
              >
                Back to dashboard
              </button>
            </>
          ) : pending ? (
            <>
              <InvitationDetails
                rows={[
                  ["Invited partner", invite!.email],
                  ["Status", "Awaiting acceptance"],
                  ["Role on acceptance", "Wedding Admin"],
                ]}
              />
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <button
                  disabled={busy}
                  className={inviteSecondary + " text-[#932d2d]"}
                  onClick={() => submit("cancel")}
                >
                  Cancel invitation
                </button>
                <button
                  disabled={busy}
                  className={invitePrimary}
                  onClick={() => submit("resend")}
                >
                  Resend invitation
                </button>
              </div>
            </>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                void submit("send");
              }}
              className="flex flex-col gap-4 sm:gap-5"
            >
              <div>
                <label
                  htmlFor="partner-email"
                  className="block text-sm font-semibold"
                >
                  Partner’s email address
                </label>
                <input
                  id="partner-email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="Enter your partner’s email"
                  aria-invalid={!!invalid}
                  aria-describedby={
                    invalid ? "partner-email-error" : "partner-email-help"
                  }
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setInvalid("");
                    setError("");
                  }}
                  className="mt-2 min-h-11 w-full rounded-lg border border-home-line px-3.5 text-base focus:outline-home-primary aria-invalid:border-red-700"
                />
                <p
                  id="partner-email-help"
                  className="mt-1.5 text-[13px]/5 text-home-muted"
                >
                  We’ll send a secure invitation to this email address.
                </p>
                {invalid && (
                  <p
                    id="partner-email-error"
                    role="alert"
                    className="text-sm text-red-800"
                  >
                    {invalid}
                  </p>
                )}
              </div>
              <div className="flex items-start gap-3 rounded-xl border border-home-line bg-home-paper px-4 py-3">
                <Icon
                  name="shield"
                  className="mt-0.5 size-5 shrink-0 text-home-primary"
                />
                <div>
                  <strong className="text-sm">Shared admin access</strong>
                  <p className="mt-1 text-[13px]/5 text-home-muted">
                    Once your partner accepts with their verified matching
                    email, they’ll share full Wedding Admin access across
                    events, guests, tasks, vendors, expenses, settings and team
                    management.
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={busy}
                  className={inviteSecondary + " max-sm:hidden!"}
                  onClick={() => dialog.current?.close()}
                >
                  Cancel
                </button>
                <button disabled={busy} className={invitePrimary}>
                  {busy ? "Sending…" : "Send invitation"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </div>
  );
}

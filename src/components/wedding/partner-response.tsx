"use client";
import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { invitePrimary, inviteSecondary } from "./invitation-details";
import { auth } from "@/components/account/account-form";
import { respondToInvitation } from "@/app/partner-invite/actions";
export function PartnerResponse({
  token,
  switchAccount = false,
}: {
  token: string;
  switchAccount?: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  function act(decision: "accept" | "decline" | "switch") {
    start(async () => {
      try {
        if (decision === "switch") {
          const r = await auth.signOut();
          if (r.error) throw Error();
          window.location.replace("/login?invite=" + token);
          return;
        }
        const message = await respondToInvitation(token, decision);
        if (message) {
          setError(message);
          return;
        }
        if (decision === "decline") router.replace("/");
        else router.refresh();
      } catch {
        setError("Unable to complete this action. Please try again.");
      }
    });
  }
  return (
    <>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {!switchAccount && (
          <button
            disabled={busy}
            onClick={() => act("decline")}
            className={inviteSecondary}
          >
            Decline
          </button>
        )}
        <button
          disabled={busy}
          onClick={() => act(switchAccount ? "switch" : "accept")}
          className={invitePrimary + (switchAccount ? " w-full" : "")}
        >
          {busy
            ? "Please wait…"
            : switchAccount
              ? "Sign out and switch account"
              : "Accept invitation & join →"}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-red-800">
          {error}
        </p>
      )}
    </>
  );
}

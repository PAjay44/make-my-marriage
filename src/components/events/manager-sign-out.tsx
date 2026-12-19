"use client";
import { useState } from "react";
import { auth } from "@/components/account/account-form";
export function ManagerSignOut({
  token,
  returnTo,
}: {
  token?: string;
  returnTo?: string;
}) {
  const [error, setError] = useState("");
  return (
    <>
      <button
        className="underline"
        onClick={async () => {
          try {
            const r = await auth.signOut();
            if (r.error) throw Error();
            window.location.replace(
              returnTo ?? (token ? "/login?eventInvite=" + token : "/login"),
            );
          } catch {
            setError("Unable to sign out. Try again.");
          }
        }}
      >
        {token || returnTo ? "Switch to the invited account" : "Sign out"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

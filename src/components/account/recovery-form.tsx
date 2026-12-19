"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  auth,
  buttonClass,
  inputClass,
  heading,
  PasswordField,
  FieldError,
} from "./account-form";

import { useAccountValidation } from "./use-account-validation";
type Step = "email" | "sent" | "reset" | "done" | "invalid";
const titles: Record<Step, string> = {
  email: "Forgot password?",
  sent: "Check your email.",
  reset: "Set a new password",
  done: "Password updated.",
  invalid: "This reset link is no longer valid",
};
const descriptions = {
  email:
    "Enter your email address and we’ll send you a link to reset your password.",
  reset: "Choose a new password for your account.",
  done: "You can now log in with your new password.",
  invalid:
    "Password reset links expire after a short time or once they have already been used.",
};

export function RecoveryForm({ token }: { token?: string }) {
  const [step, setStep] = useState<Step>(
    token === undefined ? "email" : token ? "reset" : "invalid",
  );
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const validation = useAccountValidation(true);
  const [resent, setResent] = useState(false);

  async function sendLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (step === "email" && !validation.canSubmit(event.currentTarget)) return;
    setBusy(true);
    setError("");
    setResent(false);
    try {
      const result = await auth.requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });
      if (result.error)
        setError(
          result.error.status === 429
            ? "Please wait before requesting another link."
            : "Unable to request a reset link. Please try again.",
        );
      else {
        setResent(step === "sent");
        setStep("sent");
      }
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    const data = new FormData(event.currentTarget);
    const newPassword = String(data.get("password"));
    const confirmation = data.get("confirmation");
    if (!validation.canSubmit(event.currentTarget)) return;
    const resetData = { newPassword, token, confirmation };
    setBusy(true);
    setError("");
    try {
      const result = await auth.resetPassword(resetData);
      if (result.error?.code === "INVALID_TOKEN") setStep("invalid");
      else if (result.error)
        setError(
          result.error.message ||
            "Unable to reset your password. Please try again.",
        );
      else setStep("done");
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const feedback = error && (
    <p role="alert" className="text-sm text-red-800">
      {error}
    </p>
  );
  return (
    <section aria-live="polite">
      <h1 className={heading}>{titles[step]}</h1>
      <p className="mt-2 mb-6 text-[15px] leading-6 text-home-muted">
        {step === "sent" ? (
          <>
            If an account exists for{" "}
            <strong className="break-all">{email.trim()}</strong>, we’ll send a
            password reset link.
          </>
        ) : (
          descriptions[step]
        )}
      </p>
      {(step === "email" || step === "sent") && (
        <form
          noValidate
          onBlur={validation.update}
          onChange={(e) => {
            validation.update(e);
            setError("");
          }}
          className="space-y-4"
          onSubmit={sendLink}
        >
          {step === "email" && (
            <div>
              <label htmlFor="email" className="block text-sm font-medium">
                Email address
              </label>
              <input
                className={inputClass + " mt-1.5"}
                type="email"
                id="email"
                name="email"
                aria-invalid={!!validation.errors.email}
                aria-describedby={
                  validation.errors.email ? "email-error" : undefined
                }
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                disabled={busy}
                onChange={(e) => setEmail(e.target.value)}
              />
              <FieldError name="email" message={validation.errors.email} />
            </div>
          )}
          {feedback}
          <button className={buttonClass} disabled={busy}>
            {busy
              ? "Requesting…"
              : step === "email"
                ? "Send reset link"
                : "Resend link"}
          </button>
          {step === "sent" && (
            <button
              type="button"
              disabled={busy}
              className="block w-full text-sm underline"
              onClick={() => {
                validation.reset();
                setEmail("");
                setError("");
                setResent(false);
                setStep("email");
              }}
            >
              Use a different email
            </button>
          )}
          {resent && (
            <p role="status" className="text-sm">
              Another link requested. Please check your inbox.
            </p>
          )}
        </form>
      )}
      {step === "reset" && (
        <form
          className="space-y-4"
          onSubmit={resetPassword}
          noValidate
          onBlur={validation.update}
          onChange={(event) => {
            validation.update(event);
            setError("");
          }}
        >
          <PasswordField
            signup
            label="New password"
            error={validation.errors.password}
          />
          <PasswordField
            signup
            confirm
            error={validation.errors.confirmation}
            label="Confirm new password"
          />
          {feedback}
          <button className={buttonClass} disabled={busy}>
            {busy ? "Resetting…" : "Reset password"}
          </button>
        </form>
      )}
      {step === "invalid" && (
        <Link
          href="/forgot-password"
          className={buttonClass + " flex items-center justify-center"}
        >
          Request a new link
        </Link>
      )}
      <Link
        href="/login"
        className={
          step === "done"
            ? buttonClass + " flex items-center justify-center"
            : "mt-5 block text-center text-sm font-medium text-home-primary underline"
        }
      >
        {step === "done" ? "Back to login" : "← Back to login"}
      </Link>
    </section>
  );
}

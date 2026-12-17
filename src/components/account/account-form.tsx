"use client";

import { createAuthClient } from "better-auth/react";
import { redirect, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

import { passwordHint } from "@/modules/auth/validation";
import { useAccountValidation } from "./use-account-validation";
export const auth = createAuthClient();
import { operatorTokenPattern } from "@/modules/task/schema";
import { managerTokenPattern } from "@/modules/events/schema";
import { isPartnerToken } from "@/modules/partner-invitation/link";
export const inputClass =
  "h-12 w-full rounded border border-home-line bg-white px-4 text-base focus:outline-home-primary aria-invalid:border-red-700";
export const buttonClass =
  "min-h-12 w-full cursor-pointer rounded bg-home-primary px-4 font-medium text-white hover:bg-home-primary-hover disabled:opacity-60";
export const heading =
  "font-home-display text-[38px] leading-tight lg:text-[44px]";

export function FieldError({
  name,
  message,
}: {
  name: string;
  message?: string;
}) {
  return message ? (
    <p role="alert" id={name + "-error"} className="mt-1 text-sm text-red-800">
      {message}
    </p>
  ) : null;
}

export function PasswordField({
  confirm = false,
  label: customLabel,
  error,
  signup,
}: {
  confirm?: boolean;
  label?: string;
  error?: string;
  signup: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const id = confirm ? "confirmation" : "password";
  const label = customLabel ?? (confirm ? "Confirm password" : "Password");
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          className={inputClass + " pr-16"}
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          autoComplete={signup ? "new-password" : "current-password"}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={
            [signup && !confirm && "password-hint", error && id + "-error"]
              .filter(Boolean)
              .join(" ") || undefined
          }
          placeholder={
            confirm ? "Re-enter your password" : "Enter your password"
          }
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 px-3 text-sm text-home-primary"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
      <FieldError name={id} message={error} />
      {signup && !confirm && (
        <p id="password-hint" className="mt-1 text-xs text-home-muted">
          {passwordHint}
        </p>
      )}
    </div>
  );
}

export function AccountForm({
  signup,
  notice,
}: {
  signup: boolean;
  notice?: string;
}) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (notice && url.searchParams.get("verified") === "1") {
      url.searchParams.delete("verified");
      window.history.replaceState(window.history.state, "", url);
    }
  }, [notice]);
  const params = useSearchParams();
  const manager = params.get("eventInvite");
  const partner = params.get("invite");
  const eventToken =
    manager && managerTokenPattern.test(manager) ? manager : null;
  const operator = params.get("operatorInvite");
  const operatorToken =
    operator && operatorTokenPattern.test(operator) ? operator : null;
  const query = operatorToken
    ? "?operatorInvite=" + operatorToken
    : eventToken
      ? "?eventInvite=" + eventToken
      : isPartnerToken(partner)
        ? "?invite=" + partner
        : "";
  const destination = operatorToken
    ? "/operator-invite/" + operatorToken
    : eventToken
      ? "/event-invite/" + eventToken
      : query
        ? "/partner-invite/" + partner
        : "/weddings";
  const callbackURL = "/login?verified=1" + (query ? "&" + query.slice(1) : "");
  const validation = useAccountValidation(signup);
  const [emailToVerify, setEmailToVerify] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [resent, setResent] = useState(false);
  const { data: session } = auth.useSession();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!validation.canSubmit(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const name = String(form.get("name") ?? "").trim();
    setError("");
    const confirmation = form.get("confirmation");
    const signupData = { name, email, password, confirmation, callbackURL };
    setBusy(true);
    try {
      const result = signup
        ? await auth.signUp.email(signupData)
        : await auth.signIn.email({ email, password });
      if (result.error) {
        if (result.error.code === "EMAIL_NOT_VERIFIED") setEmailToVerify(email);
        else setError(result.error.message || "Please try again.");
      } else if (signup) setEmailToVerify(email);
      else window.location.replace(destination);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    setError("");
    setResent(false);
    try {
      const result = await auth.sendVerificationEmail({
        email: emailToVerify,
        callbackURL,
      });
      if (result.error) setError(result.error.message || "Please try again.");
      else setResent(true);
    } catch {
      setError("Unable to request another email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const feedback = error && (
    <p
      role="alert"
      className="my-3 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
    >
      {error}
    </p>
  );
  if (session) redirect(destination);
  if (emailToVerify)
    return (
      <section aria-live="polite">
        <h1 className={heading}>Verify your email.</h1>
        <p className="my-5 text-home-muted">
          If verification is needed, check{" "}
          <strong className="break-all">{emailToVerify}</strong> for your
          verification link. Open it to activate your account.
        </p>
        {feedback}
        <button className={buttonClass} disabled={busy} onClick={resend}>
          {busy ? "Requesting…" : "Resend verification email"}
        </button>
        {resent && (
          <p role="status" className="my-3 text-sm">
            Verification email requested. Please check your inbox.
          </p>
        )}
        <button
          className="mt-4 text-sm underline"
          disabled={busy}
          onClick={() => {
            validation.reset();
            setEmailToVerify("");
            setError("");
            setResent(false);
          }}
        >
          Use a different email
        </button>
        <Link
          href={"/login" + query}
          className="ml-5 text-sm underline"
          onClick={() => setEmailToVerify("")}
        >
          Sign in
        </Link>
      </section>
    );
  return (
    <section>
      <h1 className={heading}>
        {signup ? "Begin something beautiful." : "Welcome back."}
      </h1>
      <p className="mt-2 mb-6 text-[15px] leading-6 text-home-muted">
        {signup
          ? "Create your personal account first. You’ll create or join a wedding workspace afterward."
          : "Sign in to continue planning your celebration."}
      </p>
      {notice && (
        <p role="status" className="mb-4 rounded bg-home-surface p-3 text-sm">
          {notice}
        </p>
      )}
      {feedback}
      <form
        noValidate
        onBlur={validation.update}
        onChange={(event) => {
          validation.update(event);
          setError("");
        }}
        onSubmit={submit}
        className="space-y-4"
      >
        {signup && (
          <div>
            <label htmlFor="name" className="block text-sm font-medium">
              Full name
            </label>
            <input
              className={inputClass + " mt-1.5"}
              required
              id="name"
              aria-invalid={!!validation.errors.name}
              aria-describedby={
                validation.errors.name ? "name-error" : undefined
              }
              name="name"
              autoComplete="name"
              placeholder="Enter your full name"
            />
            <FieldError name="name" message={validation.errors.name} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            Email address
          </label>
          <input
            className={inputClass + " mt-1.5"}
            required
            type="email"
            id="email"
            aria-invalid={!!validation.errors.email}
            aria-describedby={
              validation.errors.email ? "email-error" : undefined
            }
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
          />
          <FieldError name="email" message={validation.errors.email} />
        </div>
        <PasswordField signup={signup} error={validation.errors.password} />
        {signup && (
          <PasswordField
            confirm
            signup
            error={validation.errors.confirmation}
          />
        )}
        {!signup && (
          <Link
            href="/forgot-password"
            className="block text-right text-sm font-medium text-home-primary underline"
          >
            Forgot password?
          </Link>
        )}
        <button className={buttonClass} disabled={busy}>
          {busy ? "Please wait…" : signup ? "Create Account" : "Sign In"}
        </button>
      </form>
      <p className="mt-5 text-center text-sm">
        {signup ? "Already have an account?" : "New to Make My Marriage?"}{" "}
        <Link
          className="font-medium underline"
          href={(signup ? "/login" : "/signup") + query}
        >
          {signup ? "Sign In" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}

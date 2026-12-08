"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { weddingSchema, type WeddingDetails } from "@/modules/wedding/schema";
const cities: Record<string, string> = {
  "Jaipur, Rajasthan": "Asia/Kolkata",
  "Udaipur, Rajasthan": "Asia/Kolkata",
  "Mumbai, Maharashtra": "Asia/Kolkata",
  "New Delhi, Delhi": "Asia/Kolkata",
  "London, United Kingdom": "Europe/London",
};
const zones = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
  "UTC",
];
const input =
  "mt-2 block min-h-12 w-full rounded border border-home-line bg-white px-3 text-base font-normal focus:outline-home-primary aria-invalid:border-red-700";
const primary =
  "inline-flex min-h-12 items-center justify-center rounded bg-home-primary px-6 font-medium text-white hover:bg-home-primary-hover disabled:opacity-60";
type EditWedding = { id: string; version: number; details: WeddingDetails };
export function SetupForm({ editing }: { editing?: EditWedding }) {
  const [zone, setZone] = useState(editing?.details.timeZone ?? "Asia/Kolkata");
  const manualZone = useRef(!!editing);
  const key = useRef<string | null>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending.current) return;
    const form = e.currentTarget;
    const data = weddingSchema.safeParse(
      Object.fromEntries(new FormData(form)),
    );
    if (!data.success) {
      const messages: Record<string, string> = {};
      for (const issue of data.error.issues)
        messages[String(issue.path[0])] ??= issue.message;
      setErrors(messages);
      (
        form.elements.namedItem(Object.keys(messages)[0]) as HTMLElement
      )?.focus();
      return;
    }
    setErrors({});
    setError("");
    pending.current = true;
    setBusy(true);
    try {
      key.current ??= crypto.randomUUID();
      const response = await fetch(
        editing ? "/api/v1/weddings/" + editing.id : "/api/v1/weddings",
        {
          method: editing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": key.current,
          },
          body: JSON.stringify(
            editing ? { ...data.data, version: editing.version } : data.data,
          ),
        },
      );
      const body = await response.json();
      if (!response.ok) {
        setError(body.message);
        return;
      }
      window.location.replace("/weddings/" + body.data.id);
    } catch {
      setError(
        "We couldn’t save your wedding right now. Your details are preserved. Please try again.",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  function field(name: keyof WeddingDetails) {
    return {
      name,
      id: name,
      ...(editing && name !== "timeZone"
        ? { defaultValue: editing.details[name] }
        : {}),
      "aria-invalid": !!errors[name],
      "aria-describedby": errors[name] ? name + "-error" : undefined,
    };
  }
  function message(name: string) {
    return (
      errors[name] && (
        <span
          role="alert"
          id={name + "-error"}
          className="mt-1 block text-sm font-normal text-red-800"
        >
          {errors[name]}
        </span>
      )
    );
  }
  return (
    <>
      {!editing && <p className="home-eyebrow">Your wedding begins here</p>}
      <h1 className="mt-2 font-home-display text-[38px] leading-tight lg:text-5xl">
        {editing ? "Edit wedding" : "Let’s begin with your wedding."}
      </h1>
      <p className="mt-2 mb-7 max-w-xl text-home-muted">
        {editing
          ? "Update your wedding details."
          : "A few details to create your own planning space. You can organize the rest as you go."}
      </p>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </p>
      )}
      <form noValidate onSubmit={submit}>
        <fieldset
          disabled={busy}
          className="grid gap-x-5 gap-y-5 sm:grid-cols-2"
        >
          {(
            [
              ["brideName", "Bride’s name"],
              ["groomName", "Groom’s name"],
            ] as const
          ).map(([name, label]) => (
            <div key={name}>
              <label htmlFor={name}>{label}</label>
              <input
                {...field(name)}
                required
                className={input}
                placeholder={"Enter " + label.toLowerCase()}
              />
              {message(name)}
            </div>
          ))}
          <div>
            <label htmlFor="weddingDate">Wedding date</label>
            <input
              {...field("weddingDate")}
              type="date"
              required
              className={input}
            />
            {message("weddingDate")}
            <p className="mt-1 text-xs text-home-muted">
              Primary date. Individual ceremonies are scheduled later.
            </p>
          </div>
          <div>
            <label htmlFor="location">Wedding location</label>
            <input
              {...field("location")}
              list="wedding-cities"
              required
              className={input}
              placeholder="Enter city or wedding location"
              onChange={(e) => {
                const suggestion = cities[e.target.value];
                if (suggestion && !manualZone.current) setZone(suggestion);
              }}
            />
            <datalist id="wedding-cities">
              {Object.keys(cities).map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
            {message("location")}
            <p className="mt-1 text-xs text-home-muted">
              Type any city or pick a suggestion.
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="timeZone">Timezone</label>
            <select
              {...field("timeZone")}
              value={zone}
              onChange={(e) => {
                manualZone.current = true;
                setZone(e.target.value);
              }}
              className={input}
            >
              {zones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
            {message("timeZone")}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description">
              About your wedding{" "}
              <span className="text-home-muted">(Optional)</span>
            </label>
            <textarea
              {...field("description")}
              rows={3}
              className={input + " py-3"}
              placeholder="Add a little about your celebration…"
            />
            {message("description")}
          </div>
        </fieldset>
        <div className="mt-6 flex items-center justify-between border-t border-home-line pt-5">
          <Link
            href={editing ? "/weddings/" + editing.id : "/"}
            className="px-2 py-3 text-sm"
          >
            ← Back
          </Link>
          <button disabled={busy} className={primary}>
            {busy ? "Saving…" : editing ? "Save changes" : "Create Wedding"}
          </button>
        </div>
        {!editing && (
          <p className="mt-4 text-xs leading-relaxed text-home-muted">
            Creating a wedding makes you its first administrator. You can invite
            your partner as a co-admin later.
          </p>
        )}
      </form>
    </>
  );
}

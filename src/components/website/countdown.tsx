"use client";

import { useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  const timer = window.setInterval(callback, 1000);
  return () => window.clearInterval(timer);
}
const currentMinute = () => Math.floor(Date.now() / 60000) * 60000;
const serverTime = () => null;

function midnight(date: string, zone: string) {
  const target = Date.parse(date + "T00:00:00Z");
  let instant = target;
  try {
    const formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    for (let i = 0; i < 3; i++) {
      const parts = Object.fromEntries(
        formatter
          .formatToParts(new Date(instant))
          .map((p) => [p.type, p.value]),
      );
      const local = Date.parse(
        parts.year +
          "-" +
          parts.month +
          "-" +
          parts.day +
          "T" +
          parts.hour +
          ":" +
          parts.minute +
          ":" +
          parts.second +
          "Z",
      );
      instant += target - local;
    }
  } catch {
    return target;
  }
  return instant;
}
export function Countdown({
  date,
  timeZone = "UTC",
}: {
  date: string;
  timeZone?: string;
}) {
  const now = useSyncExternalStore(subscribe, currentMinute, serverTime);
  const target = midnight(date, timeZone);
  const minutes =
    now === null || !Number.isFinite(target)
      ? null
      : Math.max(0, Math.floor((target - now) / 60000));
  const values =
    minutes === null
      ? ["–", "–", "–"]
      : [
          String(Math.floor(minutes / 1440)),
          String(Math.floor(minutes / 60) % 24),
          String(minutes % 60),
        ];
  return (
    <div className="flex justify-center gap-8" aria-label="Wedding countdown">
      {["Days", "Hours", "Minutes"].map((label, i) => (
        <div key={label} className="text-center">
          <span className="block font-home-display text-3xl text-home-primary">
            {values[i]}
          </span>
          <span className="text-xs tracking-widest text-home-muted uppercase">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}

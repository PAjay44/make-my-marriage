import type { GuestEvent } from "./schema";

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => entities[char]);

export function invitationEmail(
  guestName: string,
  couple: string,
  event: GuestEvent,
  link: string,
  reminder: boolean,
) {
  const subject = reminder
    ? "RSVP reminder for " + event.name
    : "You're invited to " + couple + "’s " + event.name;
  const date = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(event.date + "T00:00:00Z"));
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(event.date + "T" + event.start + ":00Z"));
  const location = event.venue + ", " + event.city;
  const intro =
    couple + " would love for you to join them for " + event.name + ".";
  const deadline = event.deadline
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(event.deadline + "T00:00:00Z"))
    : date + " at " + time;
  const text = [
    subject,
    "Dear " + guestName + ",",
    intro,
    date + " · " + time,
    location,
    "Respond to " + event.name + " RSVP: " + link,
    "No account needed. Please respond by " + deadline + ".",
  ].join("\n\n");
  const html = `<div style="background:#f8f8f3;padding:24px 12px;color:#1b211c;font-family:Arial,sans-serif">
    <div style="max-width:560px;margin:auto;background:white;border:1px solid #dce2da;border-radius:12px;padding:24px">
      <div style="font-family:Georgia,serif;font-size:20px;color:#254a39">Make My Marriage</div>
      <h1 style="font-family:Georgia,serif;font-size:28px;font-weight:normal;margin:16px 0">${escapeHtml(subject)}</h1>
      <p>Dear <strong>${escapeHtml(guestName)}</strong>, ${escapeHtml(intro)}</p>
      <div style="background:#f2f5ef;border:1px solid #dce2da;border-radius:8px;padding:14px;margin:20px 0">
        <small>DATE &amp; TIME</small><br>${escapeHtml(date + " · " + time)}<br><br>
        <small>VENUE</small><br>${escapeHtml(location)}
      </div>
      <a href="${escapeHtml(link)}" style="display:block;text-align:center;background:#254a39;color:white;padding:14px;border-radius:6px;text-decoration:none">Respond to ${escapeHtml(event.name)} RSVP</a>
      <p style="text-align:center;color:#525e55;font-size:13px">No account needed · Please respond by ${escapeHtml(deadline)}.</p>
    </div>
  </div>`;
  return { subject, text, html };
}

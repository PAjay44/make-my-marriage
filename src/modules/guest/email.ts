import type { GuestEvent } from "./schema";
import {
  formatInvitationDate,
  renderInvitation,
} from "@/integrations/invitation-template";

export function invitationEmail(
  guestName: string,
  couple: string,
  event: GuestEvent,
  link: string,
  reminder: boolean,
) {
  const date = formatInvitationDate(event.date);
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(new Date(event.date + "T" + event.start + ":00Z"));
  const deadline = event.deadline ? formatInvitationDate(event.deadline) : "";
  return renderInvitation({
    subject: reminder
      ? "RSVP reminder for " + event.name
      : "You're invited to " + couple + "'s " + event.name,
    heading: couple,
    name: guestName,
    intro: "Together with our families",
    details: [event.name, date, time + " · " + event.venue + ", " + event.city],
    description: reminder
      ? "A gentle reminder to respond to your invitation."
      : "Joyfully invite you to celebrate with them.",
    action: "View Invitation & RSVP",
    url: link,
    note: deadline
      ? "Please respond by " + deadline + "."
      : "We look forward to celebrating with you!",
    guest: true,
  });
}

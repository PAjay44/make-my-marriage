import { database } from "@/lib/mongodb";
import type { GuestCeremonyView } from "./schema";

export type GuestCeremony = Omit<GuestCeremonyView, "invited" | "sentAt"> & {
  key: string;
  attempt?: string;
  attemptAt?: Date;
  sentAt?: Date;
};
export type GuestRecord = {
  _id: string;
  weddingId: string;
  name: string;
  email: string;
  phone: string;
  ceremonies: GuestCeremony[];
  version: number;
  lastEditId?: string;
};
export const guests = () =>
  database().collection<GuestRecord>("wedding_guests");
export const rsvpSettings = () =>
  database().collection<{ _id: string; deadline: string }>(
    "guest_rsvp_settings",
  );
let indexes: Promise<unknown> | undefined;
export async function prepareGuests() {
  return (indexes ??= Promise.all([
    guests().createIndex({ weddingId: 1, email: 1 }, { unique: true }),
    guests().createIndex({ "ceremonies.key": 1 }),
    guests().createIndex({ weddingId: 1, "ceremonies.eventId": 1 }),
  ]).catch((error) => {
    indexes = undefined;
    throw error;
  }));
}

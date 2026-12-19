import { z } from "zod";

export const categories = [
  "Photography",
  "Catering",
  "Decoration",
  "Makeup",
  "Music",
  "Venue",
  "Other",
] as const;
export const serviceStatuses = ["Scheduled", "Confirmed", "Completed"] as const;
const short = z.string().trim().max(200);
export const vendorSchema = z.object({
  name: short.min(1, "Enter a vendor name."),
  category: z.enum(categories),
  phone: short,
  email: z.union([
    z.literal(""),
    z.email("Enter a valid email address.").max(254),
  ]),
  location: short,
  notes: z.string().trim().max(2000),
});
export const bookingSchema = z.object({
  events: z.array(z.uuid()).min(1, "Select at least one event."),
  amount: z.number().int().positive().max(100000000000),
  due: z.union([z.literal(""), z.iso.date()]),
  description: z.string().trim().min(1).max(2000),
});
export type VendorDetails = z.infer<typeof vendorSchema>;
export type ServiceDetails = {
  eventId: string;
  arrival: string;
  instructions: string;
  status: (typeof serviceStatuses)[number];
};
export type LedgerEntry = {
  id: string;
  kind: "Payment" | "Correction" | "Refund";
  amount: number;
  date: string;
  method: string;
  reference: string;
  reason: string;
  target: string;
  actor: string;
  createdAt: string;
};
export type Booking = {
  id: string;
  events: ServiceDetails[];
  amount: number;
  due: string;
  description: string;
  ledger: LedgerEntry[];
};

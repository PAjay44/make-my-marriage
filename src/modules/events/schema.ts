import { z } from "zod";
const required = (label: string) =>
  z
    .string()
    .trim()
    .min(1, "Enter " + label + ".")
    .max(200);
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a valid time.");
export const eventSchema = z
  .object({
    name: required("an event name"),
    date: z.iso.date("Choose a valid event date."),
    start: time,
    end: time,
    venue: required("a venue"),
    city: required("a city or location"),
    status: z.enum(["Planning", "Confirmed"]),
    visibility: z.enum(["Private", "Public"]),
    dress: z.string().trim().max(200),
    notes: z.string().trim().max(2000),
  })
  .refine((e) => e.end > e.start, {
    path: ["end"],
    message: "End time must be after start time.",
  });
export type EventDetails = z.infer<typeof eventSchema>;
export type EventView = EventDetails & {
  id: string;
  version: number;
  manager: string;
  pending: string;
};
export const managerTokenPattern = /^[a-f0-9-]{36}\.[a-f0-9]{64}$/;

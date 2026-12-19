import { z } from "zod";
import { nameError } from "../auth/validation";
const partnerName = z
  .string()
  .trim()
  .refine(
    (value) => !nameError(value),
    "Enter a name of up to 100 characters using letters, spaces, apostrophes, or hyphens.",
  );
export const weddingSchema = z.object({
  brideName: partnerName,
  groomName: partnerName,
  weddingDate: z.iso.date("Choose a valid wedding date."),
  location: z
    .string()
    .trim()
    .min(1, "Enter your wedding location.")
    .max(254, "Use 254 characters or fewer."),
  timeZone: z
    .string()
    .max(100)
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid timezone."),
  description: z
    .string()
    .trim()
    .max(2000, "Use 2,000 characters or fewer.")
    .default(""),
});
export type WeddingDetails = z.infer<typeof weddingSchema>;

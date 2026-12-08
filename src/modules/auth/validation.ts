import { z } from "zod";

export const limits = { name: 100, email: 254, password: 128 };
export const passwordHint =
  "Use 8–128 characters and at least one uppercase letter.";

const nameCharacters = new RegExp("^[\\p{L}\\p{M} '\\u2019-]+$", "u");
const letter = new RegExp("\\p{L}", "u");
const uppercase = new RegExp("\\p{Lu}", "u");
const nameSchema = z
  .string()
  .trim()
  .min(1, "Enter your full name.")
  .refine(
    (name) => Array.from(name).length <= limits.name,
    "Use 100 characters or fewer for your name.",
  )
  .refine(
    (name) => letter.test(name) && nameCharacters.test(name),
    "Use letters, spaces, apostrophes, or hyphens in your name.",
  );
const emailSchema = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .max(limits.email, "Use 254 characters or fewer for your email address.")
  .pipe(z.email("Enter a valid email address."));
const newPasswordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(limits.password, "Use 128 characters or fewer for your password.")
  .regex(uppercase, "Add at least one uppercase letter.");
const confirmationSchema = z
  .object({
    password: z.string(),
    confirmation: z.string().min(1, "Confirm your password."),
  })
  .refine(
    (data) => data.password === data.confirmation,
    "Passwords do not match.",
  );

function firstError(schema: z.ZodType, value: unknown) {
  return schema.safeParse(value).error?.issues[0]?.message;
}
export const nameError = (value: unknown) => firstError(nameSchema, value);
export const emailError = (value: unknown) => firstError(emailSchema, value);
export const passwordError = (value: unknown) =>
  firstError(newPasswordSchema, value);
export const confirmationError = (password: unknown, confirmation: unknown) =>
  firstError(confirmationSchema, { password, confirmation });

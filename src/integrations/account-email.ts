import { Resend } from "resend";

export async function sendAccountEmail(
  to: string,
  subject: string,
  text: string,
) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error("Configure the account email sender.");
  const { error } = await new Resend(key).emails.send({
    from,
    to,
    subject,
    text,
  });
  if (error) throw new Error("Resend could not deliver the account email.");
}

import { Resend } from "resend";
import { createTransport } from "nodemailer";

export async function sendAccountEmail(
  to: string,
  subject: string,
  text: string,
  html?: string,
) {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.EMAIL_TRANSPORT !== "resend"
  ) {
    const smtp = createTransport({
      host: process.env.SMTP_HOST || "127.0.0.1",
      port: Number(process.env.SMTP_PORT || 1025),
      secure: false,
      connectionTimeout: 5000,
    });
    await smtp.sendMail({
      from:
        process.env.SMTP_FROM || "Make My Marriage <weddings@localhost.test>",
      to,
      subject,
      text,
      html,
    });
    return;
  }
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error("Configure the account email sender.");
  const { error } = await new Resend(key).emails.send({
    from,
    to,
    subject,
    text,
    html,
  });
  if (error) throw new Error("Resend could not deliver the account email.");
}

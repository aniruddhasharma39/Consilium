// mailer.js
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendMail({ to, subject, html }) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY missing");
  }

  return resend.emails.send({
    from: `CARE System <${process.env.MAIL_FROM}>`,
    to,
    subject,
    html,
  });
}

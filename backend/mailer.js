import SibApiV3Sdk from "sib-api-v3-sdk";

const client = SibApiV3Sdk.ApiClient.instance;
client.authentications["api-key"].apiKey =
  process.env.BREVO_API_KEY;

const emailApi = new SibApiV3Sdk.TransactionalEmailsApi();

/**
 * Universal mail sender (NO SMTP, NO DNS)
 */
export async function sendMail({ to, subject, html }) {
  return emailApi.sendTransacEmail({
    sender: {
      name: "CARE System",
      email: "s.aniruddha3993@gmail.com", // ✅ verify this email in Brevo
    },
    to: [{ email: to }],
    subject,
    htmlContent: html,
  });
}

import nodemailer from "nodemailer";
export const APP_URL = process.env.APP_URL ?? "http://localhost:3000";
export async function sendMail(to: string, subject: string, text: string) {
  const { GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) { console.log(`[mail not configured] To: ${to}\n${subject}\n${text}`); return; }
  const t = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } });
  await t.sendMail({ from: `DocuFlow <${GMAIL_USER}>`, to, subject, text });
}

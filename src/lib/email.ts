import "server-only";
import nodemailer from "nodemailer";
import { env } from "@/lib/env";
import { isValidEmailFrom } from "@/lib/email-address";

export async function sendTransactionalEmail(to: string, subject: string, text: string): Promise<void> {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.EMAIL_FROM || !isValidEmailFrom(env.EMAIL_FROM)) {
    throw new Error("Email delivery is not configured");
  }

  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    requireTLS: env.SMTP_PORT !== 465
  });
  try {
    await transport.sendMail({ from: env.EMAIL_FROM, to, subject, text });
  } finally {
    transport.close();
  }
}

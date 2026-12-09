import "server-only";
import { z } from "zod";
import { isValidEmailFrom } from "@/lib/email-address";

const optionalText = z.preprocess((value) => value === "" ? undefined : value, z.string().optional());

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  NEXT_ALLOWED_DEV_ORIGINS: optionalText,
  SMTP_HOST: optionalText,
  SMTP_PORT: z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().int().min(1).max(65535).default(587)),
  SMTP_USER: optionalText,
  SMTP_PASSWORD: optionalText,
  EMAIL_FROM: optionalText
}).superRefine((values, context) => {
  if (process.env.NODE_ENV === "production") {
    const sslMode = new URL(values.DATABASE_URL).searchParams.get("sslmode");
    if (sslMode !== "require" && sslMode !== "verify-full") {
      context.addIssue({ code: "custom", path: ["DATABASE_URL"], message: "Production database connections must require TLS" });
    }
    if (new URL(values.BETTER_AUTH_URL).protocol !== "https:") {
      context.addIssue({ code: "custom", path: ["BETTER_AUTH_URL"], message: "Production authentication URL must use HTTPS" });
    }
    if (!values.SMTP_HOST || !values.SMTP_USER || !values.SMTP_PASSWORD || !values.EMAIL_FROM) {
      context.addIssue({ code: "custom", path: ["SMTP_HOST"], message: "Production requires a complete SMTP configuration" });
    }
  }
  if (values.EMAIL_FROM && !isValidEmailFrom(values.EMAIL_FROM)) {
    context.addIssue({ code: "custom", path: ["EMAIL_FROM"], message: "EMAIL_FROM must be a valid sender address" });
  }
});

export const env = envSchema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
  NEXT_ALLOWED_DEV_ORIGINS: process.env.NEXT_ALLOWED_DEV_ORIGINS,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT,
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASSWORD: process.env.SMTP_PASSWORD,
  EMAIL_FROM: process.env.EMAIL_FROM
});

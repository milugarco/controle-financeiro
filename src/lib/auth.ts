import "server-only";
import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { sendTransactionalEmail } from "@/lib/email";
import { env } from "@/lib/env";
import { databasePool } from "@/lib/database-pool";

const smtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD && env.EMAIL_FROM);
const requireEmailVerification = process.env.NODE_ENV === "production" || (
  process.env.NODE_ENV === "development" && smtpConfigured && process.env.E2E_TESTING !== "true"
);
const developmentTrustedOrigins = [
  env.BETTER_AUTH_URL,
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://127.0.0.1:3001",
  "http://127.0.0.1:3101",
  ...(env.NEXT_ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((hostname) => hostname.trim())
    .filter(Boolean)
    .map((hostname) => `http://${hostname}:3000`)
];

const createAuth = () => betterAuth({
  appName: "Finanças a Dois",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: databasePool,
  emailAndPassword: {
    enabled: true,
    requireEmailVerification,
    sendResetPassword: async ({ user, url }) => {
      await sendTransactionalEmail(user.email, "Redefinir senha — Finanças a Dois", `Use este link para redefinir sua senha: ${url}`);
    }
  },
  emailVerification: {
    sendOnSignUp: requireEmailVerification,
    sendOnSignIn: requireEmailVerification,
    autoSignInAfterVerification: false,
    sendVerificationEmail: async ({ user, url }) => {
      await sendTransactionalEmail(user.email, "Confirme seu email — Finanças a Dois", `Confirme seu email usando este link: ${url}`);
    }
  },
  rateLimit: {
    enabled: true,
    storage: requireEmailVerification ? "database" : "memory",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 }
    }
  },
  advanced: {
    database: { generateId: () => randomUUID() },
    useSecureCookies: process.env.NODE_ENV === "production"
  },
  trustedOrigins: process.env.NODE_ENV === "development"
    ? [...new Set(developmentTrustedOrigins)]
    : [env.BETTER_AUTH_URL]
});

type BetterAuthInstance = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as typeof globalThis & { betterAuthInstance?: BetterAuthInstance };
export const auth = globalForAuth.betterAuthInstance ?? createAuth();
if (process.env.NODE_ENV !== "production") globalForAuth.betterAuthInstance = auth;

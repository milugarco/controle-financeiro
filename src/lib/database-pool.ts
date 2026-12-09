import "server-only";
import { Pool } from "pg";
import { env } from "@/lib/env";

const globalForDatabase = globalThis as typeof globalThis & { databasePool?: Pool };

export const databasePool = globalForDatabase.databasePool ?? new Pool({
  connectionString: env.DATABASE_URL,
  max: process.env.NODE_ENV === "production" ? 5 : 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  allowExitOnIdle: process.env.NODE_ENV === "test"
});

if (process.env.NODE_ENV !== "production") globalForDatabase.databasePool = databasePool;

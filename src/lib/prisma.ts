import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databasePool } from "@/lib/database-pool";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient({
  adapter: new PrismaPg(databasePool, { disposeExternalPool: false })
});

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { canAccessHousehold } from "@/modules/households/domain/policy";

const runId = randomUUID();
const userAId = randomUUID();
const userBId = randomUUID();
let householdAId = "";
let householdBId = "";

describe("PostgreSQL household isolation", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.create({ data: { id: userAId, name: "Integration A", email: `a-${runId}@example.invalid`, emailVerified: true } });
    await prisma.user.create({ data: { id: userBId, name: "Integration B", email: `b-${runId}@example.invalid`, emailVerified: true } });
    const householdA = await prisma.household.create({ data: { name: `Household A ${runId}` } });
    const householdB = await prisma.household.create({ data: { name: `Household B ${runId}` } });
    householdAId = householdA.id;
    householdBId = householdB.id;
    await prisma.householdMember.create({ data: { householdId: householdAId, userId: userAId, role: "OWNER" } });
    await prisma.householdMember.create({ data: { householdId: householdBId, userId: userBId, role: "OWNER" } });
  });

  afterAll(async () => {
    try {
      await prisma.householdMember.deleteMany({ where: { userId: { in: [userAId, userBId] } } });
      await prisma.household.deleteMany({ where: { id: { in: [householdAId, householdBId].filter(Boolean) } } });
      await prisma.user.deleteMany({ where: { id: { in: [userAId, userBId] } } });
    } finally {
      // Prisma uses the process-wide pool; Vitest closes it after all suites finish.
    }
  });

  it("resolves each account only to its own shared-finance nucleus", async () => {
    const [memberA, memberB] = await Promise.all([
      prisma.householdMember.findUnique({ where: { userId: userAId } }),
      prisma.householdMember.findUnique({ where: { userId: userBId } })
    ]);
    expect(memberA?.householdId).toBe(householdAId);
    expect(memberB?.householdId).toBe(householdBId);
    expect(canAccessHousehold(memberA?.householdId, householdAId)).toBe(true);
    expect(canAccessHousehold(memberA?.householdId, householdBId)).toBe(false);
    expect(canAccessHousehold(memberB?.householdId, householdAId)).toBe(false);
  });

  it("allows the server-side limiter to read its persistent table", async () => {
    const entries = await prisma.rateLimit.findMany({ take: 1, select: { id: true } });
    expect(Array.isArray(entries)).toBe(true);
  });

  it("supports the case-insensitive email lookup required by auth", async () => {
    const result = await prisma.user.findFirst({
      where: { email: { equals: `a-${runId}@example.invalid`, mode: "insensitive" } },
      select: { id: true }
    });
    expect(result?.id).toBe(userAId);
  });

  it("creates a development account through Better Auth", async () => {
    const email = `auth-${randomUUID()}@example.invalid`;
    let createdUserId: string | undefined;
    try {
      const result = await auth.api.signUpEmail({ body: { name: "Auth Integration", email, password: `Test-${randomUUID()}!` } });
      createdUserId = result.user.id;
      expect(result.user.email).toBe(email);
    } finally {
      if (createdUserId) {
        await prisma.user.delete({ where: { id: createdUserId } });
      } else {
        const partialUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
        if (partialUser) await prisma.user.delete({ where: { id: partialUser.id } });
      }
    }
  });

  it("handles an HTTP-style Better Auth signup request with a trusted origin", async () => {
    const email = `http-auth-${randomUUID()}@example.invalid`;
    let createdUserId: string | undefined;
    try {
      const response = await auth.handler(new Request("http://localhost:3000/api/auth/sign-up/email", {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000" },
        body: JSON.stringify({ name: "HTTP Auth Integration", email, password: `Test-${randomUUID()}!` })
      }));
      const body = await response.json() as { user?: { id?: string; email?: string }; message?: string };
      expect(response.ok, body.message).toBe(true);
      createdUserId = body.user?.id;
      expect(body.user?.email).toBe(email);
    } finally {
      const partialUser = await prisma.user.findUnique({ where: { email }, select: { id: true } });
      const userId = createdUserId ?? partialUser?.id;
      if (userId) await prisma.user.delete({ where: { id: userId } });
    }
  });

  it("enforces one household per user with a database unique constraint", async () => {
    await expect(prisma.householdMember.create({
      data: { householdId: householdBId, userId: userAId, role: "MEMBER" }
    })).rejects.toMatchObject({ code: "P2002" });
  });
});

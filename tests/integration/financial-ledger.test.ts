import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getTransaction, listTransactions } from "@/modules/transactions/application/queries";
import { saveCategory, saveTransaction, setCategoryActive, voidTransaction } from "@/modules/transactions/application/commands";

const suffix = randomUUID();
const userA = randomUUID();
const userB = randomUUID();
let householdA = "";
let householdB = "";
let categoryId = "";
let transactionId = "";

describe("financial ledger household isolation", () => {
  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.createMany({ data: [
      { id: userA, name: "Ledger A", email: `ledger-a-${suffix}@example.invalid` },
      { id: userB, name: "Ledger B", email: `ledger-b-${suffix}@example.invalid` }
    ] });
    const [a, b] = await Promise.all([
      prisma.household.create({ data: { name: `Ledger A ${suffix}` } }),
      prisma.household.create({ data: { name: `Ledger B ${suffix}` } })
    ]);
    householdA = a.id; householdB = b.id;
    await prisma.householdMember.createMany({ data: [
      { householdId: householdA, userId: userA, role: "OWNER" },
      { householdId: householdB, userId: userB, role: "OWNER" }
    ] });
    const category = await prisma.category.create({ data: {
      householdId: householdA, name: "Test groceries", normalizedName: "test groceries", type: "EXPENSE"
    } });
    categoryId = category.id;
  });

  afterAll(async () => {
    try {
      if (householdA) await prisma.auditLog.deleteMany({ where: { householdId: householdA } });
      if (householdA) await prisma.transaction.deleteMany({ where: { householdId: householdA } });
      if (householdA) await prisma.category.deleteMany({ where: { householdId: householdA } });
      await prisma.householdMember.deleteMany({ where: { userId: { in: [userA, userB] } } });
      await prisma.household.deleteMany({ where: { id: { in: [householdA, householdB].filter(Boolean) } } });
      await prisma.user.deleteMany({ where: { id: { in: [userA, userB] } } });
    } finally {
      // Prisma uses the process-wide pool; Vitest closes it after all suites finish.
    }
  });

  it("stores exact decimal values and only exposes the entry to its household", async () => {
    const rename = new FormData(); rename.set("id", categoryId); rename.set("name", "Market"); rename.set("type", "EXPENSE");
    expect(await saveCategory(householdA, userA, rename)).toBe("saved");
    const categoryAudit = await prisma.auditLog.findFirst({ where: { householdId: householdA, module: "CATEGORIES", action: "UPDATED" } });
    expect(categoryAudit?.actorId).toBe(userA);
    expect(categoryAudit?.oldValue).toMatchObject({ name: "Test groceries" });
    expect(categoryAudit?.newValue).toMatchObject({ name: "Market" });
    expect(await setCategoryActive(householdB, userB, categoryId, false)).toBe(false);
    const form = new FormData();
    form.set("description", "Groceries"); form.set("amount", "1234,56");
    form.set("type", "EXPENSE"); form.set("occurredOn", "2026-12-09"); form.set("categoryId", categoryId);
    expect(await saveTransaction(householdA, userA, form)).toBe("saved");
    const createAudit = await prisma.auditLog.findFirst({ where: { householdId: householdA, module: "TRANSACTIONS", action: "CREATED" } });
    expect(createAudit?.actorId).toBe(userA);
    expect(createAudit?.newValue).toMatchObject({ amount: "1234.56", description: "Groceries" });
    const stored = await prisma.transaction.findFirst({ where: { householdId: householdA, description: "Groceries" } });
    expect(stored?.amount.toFixed(2)).toBe("1234.56");
    transactionId = stored!.id;
    expect(await getTransaction(householdB, transactionId)).toBeNull();
    expect((await listTransactions({ householdId: householdB, includeVoided: true })).items).toHaveLength(0);
    const filtered = await listTransactions({ householdId: householdA, includeVoided: false, query: "groc", type: "EXPENSE", categoryId, from: new Date("2026-12-09T00:00:00Z"), to: new Date("2026-12-09T23:59:59Z") });
    expect(filtered.items.map((item) => item.id)).toEqual([transactionId]);
    const edit = new FormData();
    edit.set("id", transactionId); edit.set("description", "Groceries updated"); edit.set("amount", "1200.00");
    edit.set("type", "EXPENSE"); edit.set("occurredOn", "2026-12-10"); edit.set("categoryId", categoryId); edit.set("notes", "private note must not be audited");
    expect(await saveTransaction(householdA, userA, edit)).toBe("saved");
    const updateAudit = await prisma.auditLog.findFirst({ where: { householdId: householdA, module: "TRANSACTIONS", action: "UPDATED" } });
    expect(updateAudit?.oldValue).toMatchObject({ description: "Groceries", amount: "1234.56" });
    expect(updateAudit?.newValue).toMatchObject({ description: "Groceries updated", amount: "1200.00" });
    expect(JSON.stringify(updateAudit?.newValue)).not.toContain("private note");
  });

  it("voids with an audit reason and blocks future use of inactive categories", async () => {
    expect(await voidTransaction(householdA, userA, transactionId, "Entered twice")).toBe("voided");
    expect((await listTransactions({ householdId: householdA, includeVoided: false })).items).toHaveLength(0);
    const history = await listTransactions({ householdId: householdA, includeVoided: true });
    expect(history.items[0]?.voidReason).toBe("Entered twice");
    expect(await setCategoryActive(householdA, userA, categoryId, false)).toBe(true);
    const form = new FormData();
    form.set("description", "Should fail"); form.set("amount", "1.00");
    form.set("type", "EXPENSE"); form.set("occurredOn", "2026-12-09"); form.set("categoryId", categoryId);
    expect(await saveTransaction(householdA, userA, form)).toBe("category");
  });
});

"use server";

import { createHash, randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertCanAddMember } from "@/modules/households/domain/policy";

const householdSchema = z.object({ name: z.string().trim().min(1).max(80) });
const inviteSchema = z.object({ token: z.string().trim().min(32).max(128) });

async function currentUserId() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user.id ?? null;
}

export async function createHousehold(formData: FormData) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const parsed = householdSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) redirect("/setup?error=invalid");

  await prisma.$transaction(async (tx) => {
    if (await tx.householdMember.findUnique({ where: { userId }, select: { id: true } })) {
      throw new Error("user_already_in_household");
    }
    const household = await tx.household.create({ data: { name: parsed.data.name } });
    await tx.householdMember.create({ data: { householdId: household.id, userId, role: "OWNER" } });
  });
  redirect("/dashboard");
}

export async function createHouseholdInvitation(_formData?: FormData): Promise<{ inviteCode?: string; error?: string }> {
  void _formData;
  const userId = await currentUserId();
  if (!userId) return { error: "Faça login novamente para criar o convite." };
  const member = await prisma.householdMember.findUnique({ where: { userId } });
  if (!member || member.role !== "OWNER") return { error: "Somente o responsável pelo núcleo pode criar um convite." };

  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  try {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Household" WHERE "id" = ${member.householdId}::uuid FOR UPDATE`;
    const count = await tx.householdMember.count({ where: { householdId: member.householdId } });
    assertCanAddMember(count);
    await tx.invitation.updateMany({
      where: { householdId: member.householdId, status: "PENDING" }, data: { status: "REVOKED" }
    });
    await tx.invitation.create({
      data: {
        householdId: member.householdId,
        createdById: userId,
        tokenHash,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3)
      }
    });
  }, { isolationLevel: "Serializable" });
  } catch {
    return { error: "Não foi possível criar o convite. O núcleo pode já ter dois participantes." };
  }
  return { inviteCode: rawToken };
}

export async function acceptHouseholdInvitation(formData: FormData) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const parsed = inviteSchema.safeParse({ token: formData.get("token") });
  if (!parsed.success) redirect("/setup?error=invalid_invite");
  if (await prisma.householdMember.findUnique({ where: { userId }, select: { id: true } })) {
    redirect("/setup?error=already_member");
  }

  const tokenHash = createHash("sha256").update(parsed.data.token).digest("hex");
  const invitation = await prisma.invitation.findUnique({ where: { tokenHash }, select: { householdId: true } });
  if (!invitation) redirect("/setup?error=invalid_invite");

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Household" WHERE "id" = ${invitation.householdId}::uuid FOR UPDATE`;
    const count = await tx.householdMember.count({ where: { householdId: invitation.householdId } });
    assertCanAddMember(count);
    const claimed = await tx.invitation.updateMany({
      where: { tokenHash, householdId: invitation.householdId, status: "PENDING", expiresAt: { gt: new Date() } },
      data: { status: "ACCEPTED", acceptedAt: new Date() }
    });
    if (claimed.count !== 1) throw new Error("invitation_unavailable");
    await tx.householdMember.create({ data: { householdId: invitation.householdId, userId, role: "MEMBER" } });
  }, { isolationLevel: "Serializable" });
  redirect("/dashboard");
}

import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function requireMembership() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const membership = await prisma.householdMember.findUnique({
    where: { userId: session.user.id },
    select: { id: true, householdId: true, role: true, household: { select: { name: true } } }
  });
  if (!membership) return { userId: session.user.id, membership: null };
  return { userId: session.user.id, membership };
}

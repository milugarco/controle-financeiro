export const MAX_HOUSEHOLD_MEMBERS = 2;

export function assertCanAddMember(activeMemberCount: number): void {
  if (!Number.isInteger(activeMemberCount) || activeMemberCount < 0) {
    throw new Error("invalid_member_count");
  }
  if (activeMemberCount >= MAX_HOUSEHOLD_MEMBERS) {
    throw new Error("household_full");
  }
}

export function canAccessHousehold(
  memberHouseholdId: string | null | undefined,
  requestedHouseholdId: string,
): boolean {
  return Boolean(memberHouseholdId && memberHouseholdId === requestedHouseholdId);
}

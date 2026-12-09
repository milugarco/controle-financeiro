import { describe, expect, it } from "vitest";
import { assertCanAddMember, canAccessHousehold } from "@/modules/households/domain/policy";

describe("household policy", () => {
  it("allows the second member and rejects a third", () => {
    expect(() => assertCanAddMember(1)).not.toThrow();
    expect(() => assertCanAddMember(2)).toThrow("household_full");
  });

  it("rejects malformed membership counts", () => {
    expect(() => assertCanAddMember(-1)).toThrow("invalid_member_count");
    expect(() => assertCanAddMember(1.5)).toThrow("invalid_member_count");
  });

  it("only authorizes the household derived from membership", () => {
    expect(canAccessHousehold("household-a", "household-a")).toBe(true);
    expect(canAccessHousehold("household-a", "household-b")).toBe(false);
    expect(canAccessHousehold(null, "household-a")).toBe(false);
  });
});

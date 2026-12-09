import { describe, expect, it } from "vitest";
import { isValidEmailFrom } from "@/lib/email-address";

describe("sender address validation", () => {
  it("accepts a bare email address", () => {
    expect(isValidEmailFrom("notifications@example.com")).toBe(true);
  });

  it("accepts a display name with a mailbox", () => {
    expect(isValidEmailFrom('"Financas a Dois" <notifications@example.com>')).toBe(true);
    expect(isValidEmailFrom("Financas a Dois <notifications@example.com>")).toBe(true);
  });

  it("rejects invalid addresses and header injection", () => {
    expect(isValidEmailFrom("not-an-email")).toBe(false);
    expect(isValidEmailFrom("Financas <not-an-email>")).toBe(false);
    expect(isValidEmailFrom("App <notifications@example.com>\r\nBcc: attacker@example.com")).toBe(false);
  });
});

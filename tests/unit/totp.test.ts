import { beforeAll, describe, expect, it } from "vitest";

import {
  base32Decode,
  base32Encode,
  currentStep,
  newTotpSecret,
  openSecret,
  sealSecret,
  totpAt,
  verifyTotp,
} from "../../src/server/security/totp";

// RFC 6238 appendix B, SHA-1 seed "12345678901234567890", last 6 of the 8-digit codes
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));

describe("TOTP", () => {
  beforeAll(() => {
    process.env.AUTH_SECRET = "test-secret-for-unit-tests-only-0123456789";
  });

  it("matches the RFC 6238 test vectors", () => {
    expect(totpAt(RFC_SECRET, currentStep(59_000))).toBe("287082");
    expect(totpAt(RFC_SECRET, currentStep(1_111_111_109_000))).toBe("081804");
    expect(totpAt(RFC_SECRET, currentStep(1_234_567_890_000))).toBe("005924");
    expect(totpAt(RFC_SECRET, currentStep(2_000_000_000_000))).toBe("279037");
  });

  it("round-trips base32", () => {
    const s = newTotpSecret();
    expect(base32Encode(base32Decode(s))).toBe(s);
    expect(s).toMatch(/^[A-Z2-7]{32}$/);
  });

  it("accepts the current code and one step of drift, nothing further", () => {
    const now = 1_700_000_000_000;
    const step = currentStep(now);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step), now)).toBe(step);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step - 1), now)).toBe(step - 1);
    expect(verifyTotp(RFC_SECRET, totpAt(RFC_SECRET, step - 3), now)).toBeNull();
    expect(verifyTotp(RFC_SECRET, "12345", now)).toBeNull();
  });

  it("refuses a code that was already used (replay)", () => {
    const now = 1_700_000_000_000;
    const step = currentStep(now);
    const code = totpAt(RFC_SECRET, step);
    expect(verifyTotp(RFC_SECRET, code, now, step)).toBeNull();
  });

  it("seals secrets so they can be read back but are not stored in clear", () => {
    const s = newTotpSecret();
    const sealed = sealSecret(s);
    expect(sealed).not.toContain(s);
    expect(openSecret(sealed)).toBe(s);
    expect(() => openSecret(sealed.slice(0, -2) + "xx")).toThrow();
  });
});

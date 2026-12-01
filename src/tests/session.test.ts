// @vitest-environment node
import { beforeAll, describe, expect, it } from "vitest";
import { signSession, verifySession } from "@/lib/auth/session";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret-at-least-sixteen-chars-long";
});

describe("session tokens", () => {
  it("round-trips a valid payload", async () => {
    const token = await signSession({ userId: "u-1", email: "a@b.com" });
    const payload = await verifySession(token);
    expect(payload).toEqual({ userId: "u-1", email: "a@b.com" });
  });

  it("rejects a tampered token", async () => {
    const token = await signSession({ userId: "u-1", email: "a@b.com" });
    const tampered = token.slice(0, -2) + (token.endsWith("a") ? "b" : "a");
    expect(await verifySession(tampered)).toBeNull();
  });

  it("rejects empty / missing tokens", async () => {
    expect(await verifySession(undefined)).toBeNull();
    expect(await verifySession(null)).toBeNull();
    expect(await verifySession("")).toBeNull();
    expect(await verifySession("not-a-jwt")).toBeNull();
  });
});

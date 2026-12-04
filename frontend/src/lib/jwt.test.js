import { describe, it, expect, vi, afterEach } from "vitest";
import { decodeJwt, isTokenExpired, msUntilExpiry } from "./jwt.js";

function makeToken(payload) {
  const base64url = (obj) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  // decodeJwt never checks the signature, so the third segment can be anything.
  return `${base64url({ alg: "HS256" })}.${base64url(payload)}.fake-signature`;
}

describe("decodeJwt", () => {
  it("returns the decoded payload for a well-formed token", () => {
    const token = makeToken({ sub: "officer@example.test", exp: 1999999999 });
    expect(decodeJwt(token)).toEqual({ sub: "officer@example.test", exp: 1999999999 });
  });

  it("returns null for a token with no payload segment", () => {
    expect(decodeJwt("only-one-segment")).toBeNull();
  });

  it("returns null for a token whose payload is not valid base64/JSON", () => {
    expect(decodeJwt("header.not-valid-base64!!!.sig")).toBeNull();
  });

  it("returns null for an empty string", () => {
    expect(decodeJwt("")).toBeNull();
  });
});

describe("isTokenExpired", () => {
  afterEach(() => vi.useRealTimers());

  it("is false for a token whose exp is in the future", () => {
    vi.useFakeTimers().setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const futureExp = Math.floor(new Date("2026-06-01T00:00:00Z").getTime() / 1000);
    expect(isTokenExpired(makeToken({ exp: futureExp }))).toBe(false);
  });

  it("is true for a token whose exp is exactly now", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    vi.useFakeTimers().setSystemTime(now);
    const expAtNow = Math.floor(now.getTime() / 1000);
    expect(isTokenExpired(makeToken({ exp: expAtNow }))).toBe(true);
  });

  it("is true for a token whose exp is one second in the past", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    vi.useFakeTimers().setSystemTime(now);
    const expOneSecondAgo = Math.floor(now.getTime() / 1000) - 1;
    expect(isTokenExpired(makeToken({ exp: expOneSecondAgo }))).toBe(true);
  });

  it("is true for an undecodable token", () => {
    expect(isTokenExpired("garbage")).toBe(true);
  });

  it("is true for a token with no exp claim", () => {
    expect(isTokenExpired(makeToken({ sub: "x" }))).toBe(true);
  });
});

describe("msUntilExpiry", () => {
  afterEach(() => vi.useRealTimers());

  it("returns the exact millisecond difference to a future exp", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    vi.useFakeTimers().setSystemTime(now);
    const expInTenSeconds = Math.floor(now.getTime() / 1000) + 10;
    expect(msUntilExpiry(makeToken({ exp: expInTenSeconds }))).toBe(10000);
  });

  it("returns 0, not a negative number, for an already-expired token", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    vi.useFakeTimers().setSystemTime(now);
    const expInThePast = Math.floor(now.getTime() / 1000) - 100;
    expect(msUntilExpiry(makeToken({ exp: expInThePast }))).toBe(0);
  });

  it("returns 0 for an undecodable token", () => {
    expect(msUntilExpiry("garbage")).toBe(0);
  });
});

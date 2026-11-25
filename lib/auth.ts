import { createHash, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE = "vinat_admin";

function secret(): string | null {
  return process.env.ADMIN_PASSWORD || null;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function checkPassword(password: string): boolean {
  const expected = secret();
  if (!expected) return false;
  const a = sha256(password);
  const b = sha256(expected);
  return timingSafeEqual(a, b);
}

export function sessionToken(): string | null {
  const expected = secret();
  if (!expected) return null;
  return sha256(`vinat-admin:${expected}`).toString("hex");
}

export function isValidToken(token: string | undefined | null): boolean {
  const expected = sessionToken();
  if (!expected || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
export const COOKIE = "mb_admin";
const key = () => new TextEncoder().encode(process.env.JWT_SECRET || "");
export const signToken = (p: { id: string; email: string; name: string }) =>
  new SignJWT(p).setProtectedHeader({ alg: "HS256" }).setExpirationTime("8h").sign(key());
export async function verifyToken(t?: string) {
  if (!t || !process.env.JWT_SECRET) return null;
  try { return (await jwtVerify(t, key())).payload; } catch { return null; }
}
export async function requireAdmin() {
  return verifyToken(cookies().get(COOKIE)?.value);
}

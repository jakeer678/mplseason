import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { signToken, COOKIE } from "@/lib/auth";
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  const admin = typeof email === "string" ? await (await getDb()).collection("admins").findOne({ email: email.toLowerCase().trim() }) : null;
  // compare even when no admin found to keep timing similar
  const ok = await bcrypt.compare(String(password || ""), admin?.passwordHash || "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  if (!admin || !ok) return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await signToken({ id: String(admin._id), email: admin.email, name: admin.name }), {
    httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 8 * 3600,
  });
  return res;
}

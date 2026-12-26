import { NextResponse } from "next/server";
import { AuctionError } from "./constants";

export const noStore = { "Cache-Control": "no-store" };

export function ok(data: unknown = { ok: true }, init?: ResponseInit) {
  return NextResponse.json(data, { ...init, headers: { ...noStore, ...(init?.headers || {}) } });
}

export function fail(e: unknown) {
  if (e instanceof AuctionError) return NextResponse.json({ error: e.message }, { status: e.status, headers: noStore });
  const code = (e as any)?.code;
  if (code === 11000) return NextResponse.json({ error: "That value is already in use." }, { status: 409, headers: noStore });
  console.error("[auction]", e);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500, headers: noStore });
}

export async function readJson(req: Request): Promise<Record<string, any>> {
  try { const j = await req.json(); return j && typeof j === "object" ? j : {}; } catch { return {}; }
}

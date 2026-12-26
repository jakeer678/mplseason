import { requireAdmin } from "@/lib/auth";
import { addToPool, oid, removeFromPool, setBasePrice } from "@/lib/auction/service";
import { fail, ok, readJson } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
async function admin() { const a = await requireAdmin(); return a ? { id: String(a.id), email: String(a.email) } : null; }
export async function POST(req: Request) {
  try { const a = await admin(); if (!a) return ok({ error: "Unauthorized" }, { status: 401 }); return ok(await addToPool(a, await readJson(req))); } catch (e) { return fail(e); }
}
export async function PATCH(req: Request) {
  try { const a = await admin(); if (!a) return ok({ error: "Unauthorized" }, { status: 401 }); const b = await readJson(req); await setBasePrice(a, oid(b.playerId, "player id"), b.basePrice); return ok(); } catch (e) { return fail(e); }
}
export async function DELETE(req: Request) {
  try { const a = await admin(); if (!a) return ok({ error: "Unauthorized" }, { status: 401 }); const b = await readJson(req); await removeFromPool(a, oid(b.playerId, "player id")); return ok(); } catch (e) { return fail(e); }
}

import { ObjectId } from "mongodb";
import { requireAdmin } from "@/lib/auth";
import { getBidHistory } from "@/lib/auction/queries";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(req: Request) {
  try {
    if (!(await requireAdmin())) return ok({ error: "Unauthorized" }, { status: 401 });
    const p = new URL(req.url).searchParams.get("playerId");
    return ok({ bids: await getBidHistory(p && ObjectId.isValid(p) ? new ObjectId(p) : undefined) });
  } catch (e) { return fail(e); }
}

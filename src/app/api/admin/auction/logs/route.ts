import { requireAdmin } from "@/lib/auth";
import { getLogs } from "@/lib/auction/queries";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET() {
  try {
    if (!(await requireAdmin())) return ok({ error: "Unauthorized" }, { status: 401 });
    return ok({ logs: await getLogs() });
  } catch (e) { return fail(e); }
}

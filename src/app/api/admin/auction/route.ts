import { requireAdmin } from "@/lib/auth";
import { getAdminState } from "@/lib/auction/queries";
import { updateConfig } from "@/lib/auction/service";
import { fail, ok, readJson } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(req: Request) {
  try {
    if (!(await requireAdmin())) return ok({ error: "Unauthorized" }, { status: 401 });
    const v = new URL(req.url).searchParams.get("since");
    return ok(await getAdminState(v !== null && v !== "" && !isNaN(Number(v)) ? Number(v) : undefined));
  } catch (e) { return fail(e); }
}
export async function PUT(req: Request) {
  try {
    const admin = await requireAdmin();
    if (!admin) return ok({ error: "Unauthorized" }, { status: 401 });
    await updateConfig({ id: String(admin.id), email: String(admin.email) }, await readJson(req));
    return ok();
  } catch (e) { return fail(e); }
}

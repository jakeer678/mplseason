import { requireAdmin } from "@/lib/auth";
import { deleteTeam, oid, updateTeam } from "@/lib/auction/service";
import { parseTeamForm } from "@/lib/auction/logo";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const a = await requireAdmin();
    if (!a) return ok({ error: "Unauthorized" }, { status: 401 });
    await updateTeam({ id: String(a.id), email: String(a.email) }, oid(params.id, "team id"), await parseTeamForm(req));
    return ok();
  } catch (e) { return fail(e); }
}
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  try {
    const a = await requireAdmin();
    if (!a) return ok({ error: "Unauthorized" }, { status: 401 });
    await deleteTeam({ id: String(a.id), email: String(a.email) }, oid(params.id, "team id"));
    return ok();
  } catch (e) { return fail(e); }
}

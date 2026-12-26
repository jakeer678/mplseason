import { requireAdmin } from "@/lib/auth";
import { createTeam } from "@/lib/auction/service";
import { parseTeamForm } from "@/lib/auction/logo";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const a = await requireAdmin();
    if (!a) return ok({ error: "Unauthorized" }, { status: 401 });
    return ok(await createTeam({ id: String(a.id), email: String(a.email) }, await parseTeamForm(req)), { status: 201 });
  } catch (e) { return fail(e); }
}

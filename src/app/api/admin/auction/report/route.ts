import { requireAdmin } from "@/lib/auth";
import { buildReport, REPORT_TYPES, type ReportType } from "@/lib/auction/reports";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** Admin-only CSV downloads: ?type=sold|teams|unsold|bids|transactions (opens directly in Excel). */
export async function GET(req: Request) {
  try {
    if (!(await requireAdmin())) return ok({ error: "Unauthorized" }, { status: 401 });
    const t = new URL(req.url).searchParams.get("type") || "sold";
    if (!REPORT_TYPES.includes(t as ReportType)) return ok({ error: "Unknown report type." }, { status: 400 });
    const { filename, csv } = await buildReport(t as ReportType);
    return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" } });
  } catch (e) { return fail(e); }
}

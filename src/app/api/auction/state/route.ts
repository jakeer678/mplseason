import { getPublicState } from "@/lib/auction/queries";
import { fail, ok } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** Public, read-only. ?since=<version> returns {unchanged:true} cheaply when nothing changed. */
export async function GET(req: Request) {
  try {
    const v = new URL(req.url).searchParams.get("since");
    return ok(await getPublicState(v !== null && v !== "" && !isNaN(Number(v)) ? Number(v) : undefined));
  } catch (e) { return fail(e); }
}

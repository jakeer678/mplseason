import { requireAdmin } from "@/lib/auth";
import * as svc from "@/lib/auction/service";
import { AuctionError } from "@/lib/auction/constants";
import { fail, ok, readJson } from "@/lib/auction/http";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const a = await requireAdmin();
    if (!a) return ok({ error: "Unauthorized" }, { status: 401 });
    const admin = { id: String(a.id), email: String(a.email) };
    const b = await readJson(req);
    switch (b.action) {
      case "start": await svc.startAuction(admin); break;
      case "pause": await svc.pauseAuction(admin); break;
      case "resume": await svc.resumeAuction(admin); break;
      case "end": await svc.endAuction(admin); break;
      case "reopen": await svc.reopenAuction(admin); break;
      case "select": await svc.selectPlayer(admin, b); break;
      case "startBidding": await svc.startBidding(admin); break;
      case "timer": await svc.adjustTimer(admin, b.deltaSeconds); break;
      case "bid": await svc.adminPlaceBid(admin, b); break;
      case "correctBid": await svc.correctLeadingBid(admin, b); break;
      case "sold": await svc.markSold(admin); break;
      case "unsold": await svc.markUnsold(admin, b.confirmVoid === true); break;
      case "skip": await svc.skipPlayer(admin, b.confirmVoid === true); break;
      case "undo": await svc.undoLastSale(admin); break;
      case "override": await svc.overrideSale(admin, b); break;
      case "requeueUnsold": return ok(await svc.requeueUnsold(admin, b));
      case "config": await svc.updateConfig(admin, b.config || {}); break;
      case "reset": await svc.resetAuction(admin, b.confirm); break;
      default: throw new AuctionError("Unknown action.");
    }
    return ok();
  } catch (e) { return fail(e); }
}

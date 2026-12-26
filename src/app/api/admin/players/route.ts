import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
const PAGE_SIZE = 20;

export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const db = await getDb();
  const requestedPage = Number(p.get("page") || "1");
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0
    ? Math.min(requestedPage, 1_000_000)
    : 1;
  const q = (p.get("q") || "").trim();
  const filter: any = {};
  if (q) { const r = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }; filter.$or = [{ fullName: r }, { mobileNumber: r }, { registrationId: r }]; }
  if (p.get("role")) filter.role = p.get("role");
  if (p.get("status")) filter.status = p.get("status");
  const direction = p.get("sort") === "asc" ? 1 : -1;
  const list = await db.collection("players")
    .find(filter, { projection: { photoData: 0 } })
    .sort({ createdAt: direction, _id: direction })
    .skip((page - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE + 1)
    .toArray();
  const hasMore = list.length > PAGE_SIZE;
  const players = list.slice(0, PAGE_SIZE).map((x) => ({ ...x, _id: String(x._id), photoSrc: x.photoContentType ? `/api/admin/players/${x._id}/photo` : "" }));
  const agg = await db.collection("players").aggregate([{ $facet: { r: [{ $group: { _id: "$role", n: { $sum: 1 } } }], s: [{ $group: { _id: "$status", n: { $sum: 1 } } }] } }]).toArray();
  const m = (a: any[]) => Object.fromEntries(a.map((x) => [x._id, x.n]));
  const roles = m(agg[0].r), st = m(agg[0].s);
  return NextResponse.json({ players, page, pageSize: PAGE_SIZE, hasMore, stats: { total: Object.values(roles).reduce((a: any, b: any) => a + b, 0), roles, status: st } });
}

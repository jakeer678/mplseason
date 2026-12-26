import { Binary, ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getAuctionDb } from "@/lib/auction/db";
import { AUCTION_ID, C } from "@/lib/auction/constants";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
/** Public photo for a player who is part of the auction pool (and only those). */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const db = await getAuctionDb();
  const _id = new ObjectId(params.id);
  if (!(await db.collection<any>(C.players).findOne({ auctionId: AUCTION_ID, playerId: _id }, { projection: { _id: 1 } })))
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  const p = await db.collection<any>("players").findOne({ _id }, { projection: { photoData: 1, photoContentType: 1 } });
  if (!(p?.photoData instanceof Binary)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const bytes = p.photoData.value();
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new Response(body, { headers: { "Content-Type": p.photoContentType || "image/webp", "Cache-Control": "public, max-age=60", "X-Content-Type-Options": "nosniff" } });
}

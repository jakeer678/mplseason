import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"];
const STATUS = ["Pending", "Approved", "Rejected"];
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const b = await req.json();
  const set: any = { updatedAt: new Date() };
  if (b.status !== undefined) { if (!STATUS.includes(b.status)) return NextResponse.json({ error: "Invalid status" }, { status: 400 }); set.status = b.status; }
  if (b.fullName !== undefined) { if (String(b.fullName).trim().length < 2) return NextResponse.json({ error: "Invalid name" }, { status: 400 }); set.fullName = String(b.fullName).trim(); }
  if (b.mobileNumber !== undefined) { if (!/^[6-9]\d{9}$/.test(b.mobileNumber)) return NextResponse.json({ error: "Invalid mobile number" }, { status: 400 }); set.mobileNumber = b.mobileNumber; }
  if (b.role !== undefined) { if (!ROLES.includes(b.role)) return NextResponse.json({ error: "Invalid role" }, { status: 400 }); set.role = b.role; }
  if (b.village !== undefined) set.village = String(b.village).trim().slice(0, 80);
  try {
    const r = await (await getDb()).collection("players").updateOne({ _id: new ObjectId(params.id) }, { $set: set });
    if (!r.matchedCount) return NextResponse.json({ error: "Not found" }, { status: 404 });
  } catch (e: any) {
    if (e.code === 11000) return NextResponse.json({ error: "Mobile number already used by another player." }, { status: 409 });
    throw e;
  }
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const db = await getDb();
  // Auction guard: a player who is on the block or already sold cannot be deleted (it would corrupt team rosters/purses).
  const inAuction = await db.collection("auction_players").findOne({ playerId: new ObjectId(params.id), auctionStatus: { $in: ["Live", "Sold"] } }, { projection: { auctionStatus: 1 } });
  if (inAuction) return NextResponse.json({ error: inAuction.auctionStatus === "Sold" ? "This player was sold in the auction. Undo the sale in the auction control panel before deleting." : "This player is currently on the auction block." }, { status: 409 });
  await db.collection("auction_players").deleteOne({ playerId: new ObjectId(params.id) });
  await db.collection("players").deleteOne({ _id: new ObjectId(params.id) });
  return NextResponse.json({ ok: true });
}

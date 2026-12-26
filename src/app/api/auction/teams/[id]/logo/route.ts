import { Binary, ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getAuctionDb } from "@/lib/auction/db";
import { C } from "@/lib/auction/constants";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  const t = await (await getAuctionDb()).collection<any>(C.teams).findOne({ _id: new ObjectId(params.id) }, { projection: { logoData: 1, logoContentType: 1 } });
  if (!(t?.logoData instanceof Binary)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const bytes = t.logoData.value();
  const body = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(body).set(bytes);
  return new Response(body, { headers: { "Content-Type": t.logoContentType || "image/webp", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}

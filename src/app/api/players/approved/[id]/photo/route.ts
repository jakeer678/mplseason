import { Binary, ObjectId } from "mongodb";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  if (!ObjectId.isValid(params.id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const player = await (await getDb()).collection("players").findOne(
    { _id: new ObjectId(params.id), status: "Approved" },
    { projection: { photoData: 1, photoContentType: 1 } },
  );

  if (!(player?.photoData instanceof Binary) || !["image/jpeg", "image/png", "image/webp"].includes(player.photoContentType)) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  const photoBytes = player.photoData.value();
  const body = new ArrayBuffer(photoBytes.byteLength);
  new Uint8Array(body).set(photoBytes);
  return new Response(body, {
    headers: {
      "Content-Type": player.photoContentType,
      "Cache-Control": "public, max-age=60, s-maxage=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

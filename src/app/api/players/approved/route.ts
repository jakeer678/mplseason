import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const players = await (await getDb())
    .collection("players")
    .find(
      { status: "Approved" },
      { projection: { _id: 1, fullName: 1, role: 1, photoContentType: 1 } }
    )
    .sort({ fullName: 1 })
    .toArray();

  const publicPlayers = players.map((player) => ({
    fullName: player.fullName,
    role: player.role,
    photoSrc: player.photoContentType ? `/api/players/approved/${player._id}/photo` : null,
  }));

  return NextResponse.json(
    { count: publicPlayers.length, players: publicPlayers },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } }
  );
}

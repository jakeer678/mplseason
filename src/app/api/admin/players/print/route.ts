import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { approvedPlayersPrintHtml, type ApprovedPlayer } from "@/lib/approved-players-print";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const players = await (await getDb()).collection<ApprovedPlayer>("players")
      .find({ status: "Approved" }, { projection: { _id: 0, registrationId: 1, fullName: 1, mobileNumber: 1, role: 1, village: 1 } })
      .sort({ fullName: 1, _id: 1 })
      .toArray();
    return new Response(approvedPlayersPrintHtml(players), {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Could not prepare approved players PDF:", error);
    return NextResponse.json({ error: "Could not prepare the approved players list. Please try again." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
export const dynamic = "force-dynamic";

export async function GET() {
  const s = await (await getDb()).collection("settings").findOne({ _id: "main" as any });
  return NextResponse.json({ closingDate: s?.closingDate ?? null });
}
export async function PUT(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { closingDate } = await req.json();
  await (await getDb()).collection("settings").updateOne({ _id: "main" as any }, { $set: { closingDate: closingDate || null } }, { upsert: true });
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}

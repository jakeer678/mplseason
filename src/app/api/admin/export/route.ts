import { getDb } from "@/lib/db";
export const dynamic = "force-dynamic";

export async function GET() {
  const list = await (await getDb()).collection("players").find().sort({ createdAt: -1 }).toArray();
  const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const rows = [["Registration ID", "Name", "Mobile", "Role", "Village", "Status", "Registered At"].map(esc).join(",")];
  for (const p of list) rows.push([p.registrationId, p.fullName, p.mobileNumber, p.role, p.village, p.status, new Date(p.createdAt).toLocaleString("en-IN")].map(esc).join(","));
  return new Response("\ufeff" + rows.join("\n"), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="malla-b-players.csv"' } });
}

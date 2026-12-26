import { getAuctionDb } from "./db";
import { AUCTION_ID, C } from "./constants";
import { getBidHistory, playerMap } from "./queries";

export const REPORT_TYPES = ["sold", "teams", "unsold", "bids", "transactions"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];

// Quotes every cell and neutralises spreadsheet formula injection (same approach as the existing player export).
const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""').replace(/^([=+\-@\t\r])/, "'$1")}"`;
const when = (d: any) => (d ? new Date(d).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "");
const line = (cells: any[]) => cells.map(esc).join(",");

export async function buildReport(type: ReportType): Promise<{ filename: string; csv: string }> {
  const db = await getAuctionDb();
  const col = (n: string) => db.collection<any>(n);
  const teams = await col(C.teams).find({}, { projection: { passwordHash: 0, logoData: 0 } }).sort({ teamNumber: 1 }).toArray();
  const tn = new Map(teams.map((t) => [String(t._id), t.teamName]));
  const rows: string[] = [];

  if (type === "teams") {
    rows.push(line(["Team", "Owner", "Initial purse", "Points spent", "Remaining purse", "Players bought", "Player limit"]));
    for (const t of teams) rows.push(line([t.teamName, t.ownerName, t.initialPurse, t.initialPurse - t.remainingPurse, t.remainingPurse, t.playersCount, t.playerLimit]));
  } else if (type === "sold" || type === "unsold") {
    const pool = await col(C.players).find({ auctionId: AUCTION_ID, auctionStatus: type === "sold" ? "Sold" : "Unsold" }).sort(type === "sold" ? { winningTeamId: 1, finalPrice: -1 } : { order: 1 }).toArray();
    const pm = await playerMap(db, pool.map((p) => p.playerId));
    if (type === "sold") {
      rows.push(line(["Team", "Player ID", "Player", "Role", "Base price", "Final price", "Sold at"]));
      pool.sort((x, y) => String(tn.get(String(x.winningTeamId))).localeCompare(String(tn.get(String(y.winningTeamId)))) || y.finalPrice - x.finalPrice);
      for (const p of pool) { const i = pm.get(String(p.playerId)); rows.push(line([tn.get(String(p.winningTeamId)), i?.registrationId, i?.name, i?.role, p.basePrice, p.finalPrice, when(p.soldAt)])); }
    } else {
      rows.push(line(["Player ID", "Player", "Role", "Base price", "Round"]));
      for (const p of pool) { const i = pm.get(String(p.playerId)); rows.push(line([i?.registrationId, i?.name, i?.role, p.basePrice, p.round])); }
    }
  } else if (type === "bids") {
    rows.push(line(["Time", "Player", "Team", "Bid amount", "Status", "Round"]));
    for (const b of (await getBidHistory(undefined, 2000)).reverse()) rows.push(line([when(b.at), b.playerName, b.teamName, b.amount, b.status, b.round]));
  } else {
    const tx = await col(C.transactions).find({ auctionId: AUCTION_ID }).sort({ createdAt: 1 }).toArray();
    const pm = await playerMap(db, tx.map((t) => t.playerId));
    rows.push(line(["Time", "Type", "Player", "Team", "Amount", "Admin", "Override", "Reason"]));
    for (const t of tx) rows.push(line([when(t.createdAt), t.transactionType, pm.get(String(t.playerId))?.name, tn.get(String(t.teamId)), t.amount, t.adminEmail, t.override ? "Yes" : "", t.reason || ""]));
  }
  // BOM so Excel opens UTF-8 (Kannada names etc.) correctly
  return { filename: `malla-b-auction-${type}.csv`, csv: "\ufeff" + rows.join("\r\n") };
}

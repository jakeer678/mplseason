import { Db } from "mongodb";
import { getAuctionDb } from "./db";
import { AUCTION_ID, C } from "./constants";

const col = (db: Db, n: string) => db.collection<any>(n);
const s = (v: any) => (v == null ? null : String(v));

export async function playerMap(db: Db, ids: any[], withContact = false) {
  const list = ids.length
    ? await col(db, "players").find({ _id: { $in: ids } }, { projection: { fullName: 1, role: 1, village: 1, registrationId: 1, photoContentType: 1, ...(withContact ? { mobileNumber: 1 } : {}) } }).toArray()
    : [];
  return new Map(list.map((p) => [String(p._id), {
    id: String(p._id), registrationId: p.registrationId, name: p.fullName, role: p.role, village: p.village || "",
    ...(withContact ? { mobile: p.mobileNumber } : {}),
    photoSrc: p.photoContentType ? `/api/auction/players/${p._id}/photo` : null,
  }]));
}

export async function getAdminState(since?: number) {
  const db = await getAuctionDb();
  const a = await col(db, C.auctions).findOne({ _id: AUCTION_ID });
  const serverTime = new Date().toISOString();
  if (since !== undefined && since === a.version) return { unchanged: true, version: a.version, serverTime };

  const [teams, pool, approved, lastTx] = await Promise.all([
    col(db, C.teams).find({}, { projection: { passwordHash: 0, logoData: 0 } }).sort({ teamNumber: 1 }).toArray(),
    col(db, C.players).find({ auctionId: AUCTION_ID }).sort({ order: 1 }).toArray(),
    col(db, "players").find({ status: "Approved" }, { projection: { fullName: 1, role: 1, registrationId: 1 } }).sort({ fullName: 1 }).toArray(),
    col(db, C.transactions).find({ auctionId: AUCTION_ID, transactionType: "Purchase", reversed: { $ne: true } }).sort({ createdAt: -1, _id: -1 }).limit(1).toArray(),
  ]);
  const pm = await playerMap(db, pool.map((p) => p.playerId), true);
  const tn = new Map(teams.map((t) => [String(t._id), t.teamName]));
  const inPool = new Set(pool.map((p) => String(p.playerId)));
  const counts = { Available: 0, Live: 0, Sold: 0, Unsold: 0 } as Record<string, number>;
  for (const p of pool) counts[p.auctionStatus] = (counts[p.auctionStatus] || 0) + 1;

  let currentBids: any[] = [];
  if (a.currentPlayerId)
    currentBids = (await col(db, C.bids).find({ auctionId: AUCTION_ID, playerId: a.currentPlayerId, status: { $in: ["Leading", "Outbid"] } }).sort({ bidAmount: -1 }).limit(15).toArray())
      .map((b) => ({ id: s(b._id), teamId: s(b.teamId), teamName: tn.get(String(b.teamId)) || "?", amount: b.bidAmount, at: b.timestamp, status: b.status }));

  const lt = lastTx[0];
  return {
    version: a.version, serverTime,
    auction: { ...a, currentPlayerId: s(a.currentPlayerId), highestBidTeamId: s(a.highestBidTeamId), lastEvent: a.lastEvent ? { ...a.lastEvent, playerId: s(a.lastEvent.playerId), teamId: s(a.lastEvent.teamId) } : null },
    teams: teams.map((t) => ({
      id: s(t._id), number: t.teamNumber, name: t.teamName, logoSrc: t.logoContentType ? `/api/auction/teams/${t._id}/logo?v=${t.updatedAt?.getTime?.() ?? 0}` : null,
      ownerName: t.ownerName, ownerEmail: t.ownerEmail, ownerContact: t.ownerContact,
      initialPurse: t.initialPurse, remainingPurse: t.remainingPurse, playerLimit: t.playerLimit, playersCount: t.playersCount,
    })),
    pool: pool.map((p) => ({
      id: s(p._id), player: pm.get(String(p.playerId)) || null, playerId: s(p.playerId), basePrice: p.basePrice, finalPrice: p.finalPrice, status: p.auctionStatus,
      queue: p.queue, round: p.round, order: p.order, winningTeamId: s(p.winningTeamId), winningTeamName: p.winningTeamId ? tn.get(String(p.winningTeamId)) || null : null, skipCount: p.skipCount,
    })),
    candidates: approved.filter((p) => !inPool.has(String(p._id))).map((p) => ({ id: s(p._id), registrationId: p.registrationId, name: p.fullName, role: p.role })),
    counts,
    currentBids,
    lastSale: lt ? { transactionId: s(lt._id), playerId: s(lt.playerId), playerName: pm.get(String(lt.playerId))?.name || "?", teamName: tn.get(String(lt.teamId)) || "?", amount: lt.amount } : null,
  };
}

export async function getBidHistory(playerId?: any, limit = 300) {
  const db = await getAuctionDb();
  const f: any = { auctionId: AUCTION_ID };
  if (playerId) f.playerId = playerId;
  const bids = await col(db, C.bids).find(f).sort({ timestamp: -1 }).limit(Math.min(limit, 2000)).toArray();
  const [teams, pm] = await Promise.all([col(db, C.teams).find({}, { projection: { teamName: 1 } }).toArray(), playerMap(db, [...new Set(bids.map((b) => String(b.playerId)))].map((x) => bids.find((b) => String(b.playerId) === x)!.playerId))]);
  const tn = new Map(teams.map((t) => [String(t._id), t.teamName]));
  return bids.map((b) => ({ id: s(b._id), playerId: s(b.playerId), playerName: pm.get(String(b.playerId))?.name || "?", teamId: s(b.teamId), teamName: tn.get(String(b.teamId)) || "?", amount: b.bidAmount, at: b.timestamp, status: b.status, round: b.round }));
}

export async function getLogs(limit = 150) {
  const db = await getAuctionDb();
  return (await col(db, C.logs).find({ auctionId: AUCTION_ID }).sort({ at: -1 }).limit(Math.min(limit, 1000)).toArray()).map((l) => ({ id: s(l._id), action: l.action, adminEmail: l.adminEmail, details: l.details, at: l.at }));
}

/* ------------------------------------------------------------------ public (read-only, no private fields) */

let cache: { version: number; at: number; payload: any } | null = null;

export async function getPublicState(since?: number) {
  const db = await getAuctionDb();
  const a = await col(db, C.auctions).findOne({ _id: AUCTION_ID });
  const serverTime = new Date().toISOString();
  if (since !== undefined && since === a.version) return { unchanged: true, version: a.version, serverTime };
  if (cache && cache.version === a.version && Date.now() - cache.at < 5000) return { ...cache.payload, serverTime };

  const [teams, pool] = await Promise.all([
    // explicit projection: owner email / contact / password hash are never read here
    col(db, C.teams).find({}, { projection: { teamNumber: 1, teamName: 1, ownerName: 1, logoContentType: 1, initialPurse: 1, remainingPurse: 1, playerLimit: 1, playersCount: 1, updatedAt: 1 } }).sort({ teamNumber: 1 }).toArray(),
    col(db, C.players).find({ auctionId: AUCTION_ID }).sort({ order: 1 }).toArray(),
  ]);
  const pm = await playerMap(db, pool.map((p) => p.playerId));
  const tmap = new Map(teams.map((t) => [String(t._id), t]));
  const tname = (id: any) => tmap.get(String(id))?.teamName ?? null;
  const pinfo = (id: any) => pm.get(String(id)) || null;

  const sold = pool.filter((p) => p.auctionStatus === "Sold").sort((x, y) => +new Date(y.soldAt) - +new Date(x.soldAt));
  const unsold = pool.filter((p) => p.auctionStatus === "Unsold");
  const byTeam = new Map<string, any[]>();
  for (const p of sold) { const k = String(p.winningTeamId); (byTeam.get(k) || byTeam.set(k, []).get(k)!).push({ player: pinfo(p.playerId), price: p.finalPrice }); }

  let current: any = null;
  if (a.currentPlayerId) {
    const ap = pool.find((p) => String(p.playerId) === String(a.currentPlayerId));
    const bids = await col(db, C.bids).find({ auctionId: AUCTION_ID, playerId: a.currentPlayerId, status: { $in: ["Leading", "Outbid"] } }).sort({ bidAmount: -1 }).limit(8).toArray();
    current = {
      player: pinfo(a.currentPlayerId), basePrice: ap?.basePrice ?? 0, queue: ap?.queue ?? "main",
      leaderTeamId: s(a.highestBidTeamId), leaderTeamName: a.highestBidTeamId ? tname(a.highestBidTeamId) : null,
      bids: bids.map((b) => ({ id: s(b._id), teamId: s(b.teamId), teamName: tname(b.teamId), amount: b.bidAmount, at: b.timestamp })),
    };
  }
  const ev = a.lastEvent;
  const totalSpent = teams.reduce((n, t) => n + (t.initialPurse - t.remainingPurse), 0);
  const top = sold.reduce<any>((m, p) => (!m || p.finalPrice > m.finalPrice ? p : m), null);

  const payload = {
    version: a.version, serverTime,
    auction: {
      name: a.name, status: a.status, phase: a.phase, currentBid: a.currentBid, minimumBidIncrement: a.minimumBidIncrement,
      timerEndAt: a.timerEndAt, pausedRemainingMs: a.pausedRemainingMs, bidTimerSeconds: a.bidTimerSeconds,
      maxPlayersPerTeam: a.maxPlayersPerTeam, initialPurse: a.initialPurse, totalTeams: a.totalTeams,
    },
    current,
    teams: teams.map((t) => ({
      id: s(t._id), number: t.teamNumber, name: t.teamName, ownerName: t.ownerName,
      logoSrc: t.logoContentType ? `/api/auction/teams/${t._id}/logo?v=${t.updatedAt?.getTime?.() ?? 0}` : null,
      initialPurse: t.initialPurse, remainingPurse: t.remainingPurse, spent: t.initialPurse - t.remainingPurse,
      playerLimit: t.playerLimit, playersCount: t.playersCount, roster: byTeam.get(String(t._id)) || [],
    })),
    recentSold: sold.slice(0, 20).map((p) => ({ player: pinfo(p.playerId), teamId: s(p.winningTeamId), teamName: tname(p.winningTeamId), price: p.finalPrice, soldAt: p.soldAt })),
    unsold: unsold.map((p) => ({ player: pinfo(p.playerId), basePrice: p.basePrice })),
    stats: {
      totalPlayers: pool.length, sold: sold.length, unsold: unsold.length,
      available: pool.filter((p) => p.auctionStatus === "Available" || p.auctionStatus === "Live").length,
      totalSpent, highestSale: top ? { player: pinfo(top.playerId), teamName: tname(top.winningTeamId), price: top.finalPrice } : null,
    },
    lastEvent: ev ? { type: ev.type, seq: ev.seq, at: ev.at, playerName: pinfo(ev.playerId)?.name ?? null, photoSrc: pinfo(ev.playerId)?.photoSrc ?? null, role: pinfo(ev.playerId)?.role ?? null, teamName: ev.teamId ? tname(ev.teamId) : null, amount: ev.amount ?? 0 } : null,
  };
  cache = { version: a.version, at: Date.now(), payload };
  return payload;
}

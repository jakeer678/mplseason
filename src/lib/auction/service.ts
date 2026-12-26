import bcrypt from "bcryptjs";
import { Binary, ClientSession, Db, ObjectId } from "mongodb";
import { getAuctionDb, runTxn } from "./db";
import { AUCTION_ID, AuctionError, C, MIN_TEAMS_TO_START, type AuctionDoc, type QueueName } from "./constants";

export type Admin = { id: string; email: string };
const col = (db: Db, name: string) => db.collection<any>(name);

/* ------------------------------------------------------------------ helpers */

export function oid(v: unknown, label = "id"): ObjectId {
  if (typeof v !== "string" || !ObjectId.isValid(v)) throw new AuctionError(`Invalid ${label}.`);
  return new ObjectId(v);
}
function int(v: unknown, label: string, min: number, max: number): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isSafeInteger(n) || n < min || n > max)
    throw new AuctionError(`${label} must be a whole number between ${min.toLocaleString("en-IN")} and ${max.toLocaleString("en-IN")}.`);
  return n;
}
async function getAuction(db: Db, s?: ClientSession): Promise<AuctionDoc> {
  const a = await col(db, C.auctions).findOne({ _id: AUCTION_ID }, { session: s });
  if (!a) throw new AuctionError("Auction not initialised.", 500);
  return a as AuctionDoc;
}
/** Compare-and-set on the auction document. This is the linearisation point for every state change. */
async function cas(db: Db, s: ClientSession | undefined, a: AuctionDoc, set: Record<string, unknown>) {
  const r = await col(db, C.auctions).updateOne(
    { _id: AUCTION_ID, version: a.version },
    { $set: { ...set, updatedAt: new Date() }, $inc: { version: 1 } },
    { session: s },
  );
  if (!r.matchedCount) throw new AuctionError("The auction changed while you were acting. Please check the screen and try again.", 409);
}
async function touch(db: Db, s?: ClientSession) {
  await col(db, C.auctions).updateOne({ _id: AUCTION_ID }, { $inc: { version: 1 }, $set: { updatedAt: new Date() } }, { session: s });
}
async function audit(db: Db, s: ClientSession | undefined, admin: Admin, action: string, details: Record<string, unknown> = {}) {
  await col(db, C.logs).insertOne({ auctionId: AUCTION_ID, action, adminId: admin.id, adminEmail: admin.email, details, at: new Date() }, { session: s });
}
const IDLE_RESET = { phase: "Idle", currentPlayerId: null, currentBid: 0, highestBidTeamId: null, timerEndAt: null, pausedRemainingMs: null };

/* ------------------------------------------------------------------ configuration */

export async function updateConfig(admin: Admin, b: Record<string, any>) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    const set: Record<string, unknown> = {};
    const changed: Record<string, unknown> = {};
    const beforeStart = a.status === "NotStarted";
    if (b.name !== undefined) {
      const n = String(b.name).trim();
      if (n.length < 3 || n.length > 120) throw new AuctionError("Auction name must be 3-120 characters.");
      set.name = n;
    }
    if (b.totalTeams !== undefined) {
      if (!beforeStart) throw new AuctionError("Total teams can only be changed before the auction starts.");
      const totalTeams = int(b.totalTeams, "Total teams", MIN_TEAMS_TO_START, 50);
      const existingTeams = await col(db, C.teams).countDocuments({}, { session: s });
      if (totalTeams < existingTeams) throw new AuctionError(`Total teams cannot be less than existing teams (${existingTeams}).`);
      set.totalTeams = totalTeams;
    }
    if (b.initialPurse !== undefined) {
      if (!beforeStart) throw new AuctionError("The initial purse can only be changed before the auction starts.");
      set.initialPurse = int(b.initialPurse, "Initial purse", 100, 10_000_000);
    }
    if (b.maxPlayersPerTeam !== undefined) {
      if (!beforeStart) throw new AuctionError("Maximum players per team can only be changed before the auction starts.");
      set.maxPlayersPerTeam = int(b.maxPlayersPerTeam, "Maximum players per team", 1, 50);
    }
    if (b.minimumBidIncrement !== undefined) set.minimumBidIncrement = int(b.minimumBidIncrement, "Minimum bid increment", 1, 1_000_000);
    if (b.defaultBasePrice !== undefined) set.defaultBasePrice = int(b.defaultBasePrice, "Default base price", 1, 1_000_000);
    if (b.bidTimerSeconds !== undefined) set.bidTimerSeconds = int(b.bidTimerSeconds, "Bid timer (seconds)", 5, 900);
    if (b.extendOnBidSeconds !== undefined) set.extendOnBidSeconds = int(b.extendOnBidSeconds, "Timer extension on bid (seconds)", 0, 300);
    if (!Object.keys(set).length) throw new AuctionError("Nothing to update.");
    Object.assign(changed, set);
    await cas(db, s, a, set);
    if (set.initialPurse !== undefined)
      await col(db, C.teams).updateMany({}, { $set: { initialPurse: set.initialPurse, remainingPurse: set.initialPurse, updatedAt: new Date() } }, { session: s });
    if (set.maxPlayersPerTeam !== undefined)
      await col(db, C.teams).updateMany({}, { $set: { playerLimit: set.maxPlayersPerTeam, updatedAt: new Date() } }, { session: s });
    await audit(db, s, admin, "CONFIG_UPDATE", changed);
  });
}

/* ------------------------------------------------------------------ teams */

export type TeamInput = {
  teamName?: string; ownerName?: string; ownerEmail?: string; ownerContact?: string; password?: string; logo?: Buffer | null;
};
function cleanTeam(b: TeamInput, partial: boolean) {
  const out: Record<string, any> = {};
  const need = (k: keyof TeamInput) => !partial || b[k] !== undefined;
  if (need("teamName")) { const v = String(b.teamName ?? "").trim(); if (v.length < 2 || v.length > 40) throw new AuctionError("Team name must be 2-40 characters."); out.teamName = v; }
  if (need("ownerName")) { const v = String(b.ownerName ?? "").trim(); if (v.length < 2 || v.length > 80) throw new AuctionError("Enter the owner's name."); out.ownerName = v; }
  if (need("ownerEmail")) { const v = String(b.ownerEmail ?? "").trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.length > 120) throw new AuctionError("Enter a valid owner email (used as the login ID)."); out.ownerEmail = v; }
  if (need("ownerContact")) { const v = String(b.ownerContact ?? "").trim(); if (!/^[0-9+\-\s]{7,20}$/.test(v)) throw new AuctionError("Enter a valid owner contact number."); out.ownerContact = v; }
  return out;
}
function checkPassword(p: unknown) {
  if (typeof p !== "string" || p.length < 8 || p.length > 72) throw new AuctionError("Password must be 8-72 characters.");
  return p;
}

export async function createTeam(admin: Admin, b: TeamInput) {
  const db = await getAuctionDb();
  const fields = cleanTeam(b, false);
  const password = checkPassword(b.password);
  const passwordHash = await bcrypt.hash(password, 12);
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "NotStarted") throw new AuctionError("Teams can only be created before the auction starts.");
    const existing = await col(db, C.teams).find({}, { projection: { teamNumber: 1 }, session: s }).toArray();
    if (existing.length >= a.totalTeams) throw new AuctionError(`Maximum ${a.totalTeams} teams allowed. All ${a.totalTeams} team slots are filled.`);
    const used = new Set(existing.map((t) => t.teamNumber));
    let teamNumber = 1; while (used.has(teamNumber)) teamNumber++;
    const now = new Date();
    const doc: Record<string, any> = {
      teamNumber, ...fields, passwordHash, credVersion: 1,
      initialPurse: a.initialPurse, remainingPurse: a.initialPurse, playerLimit: a.maxPlayersPerTeam, playersCount: 0,
      createdAt: now, updatedAt: now,
    };
    if (b.logo) { doc.logoData = new Binary(b.logo); doc.logoContentType = "image/webp"; }
    let r;
    try { r = await col(db, C.teams).insertOne(doc, { session: s }); }
    catch (e: any) { if (e?.code === 11000) throw new AuctionError("A team with that owner email (or number) already exists.", 409); throw e; }
    await touch(db, s);
    await audit(db, s, admin, "TEAM_CREATE", { teamId: String(r.insertedId), teamName: fields.teamName });
    return { id: String(r.insertedId) };
  });
}

export async function updateTeam(admin: Admin, id: ObjectId, b: TeamInput) {
  const db = await getAuctionDb();
  const fields = cleanTeam(b, true);
  const passwordHash = b.password ? await bcrypt.hash(checkPassword(b.password), 12) : null;
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "NotStarted" && (fields.teamName !== undefined || b.logo))
      throw new AuctionError("Team name and logo can only be edited before the auction starts.");
    const set: Record<string, any> = { ...fields, updatedAt: new Date() };
    const update: Record<string, any> = { $set: set };
    if (b.logo) { set.logoData = new Binary(b.logo); set.logoContentType = "image/webp"; }
    if (passwordHash) { set.passwordHash = passwordHash; update.$inc = { credVersion: 1 }; }
    let r;
    try { r = await col(db, C.teams).updateOne({ _id: id }, update, { session: s }); }
    catch (e: any) { if (e?.code === 11000) throw new AuctionError("Another team already uses that owner email.", 409); throw e; }
    if (!r.matchedCount) throw new AuctionError("Team not found.", 404);
    await touch(db, s);
    await audit(db, s, admin, passwordHash ? "TEAM_UPDATE_PASSWORD_RESET" : "TEAM_UPDATE", { teamId: String(id), fields: Object.keys(fields), logo: !!b.logo });
  });
}

export async function deleteTeam(admin: Admin, id: ObjectId) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "NotStarted") throw new AuctionError("Teams can only be deleted before the auction starts.");
    const r = await col(db, C.teams).deleteOne({ _id: id }, { session: s });
    if (!r.deletedCount) throw new AuctionError("Team not found.", 404);
    await touch(db, s);
    await audit(db, s, admin, "TEAM_DELETE", { teamId: String(id) });
  });
}

/* ------------------------------------------------------------------ player pool */

export async function addToPool(admin: Admin, b: { playerIds?: unknown; all?: unknown; basePrice?: unknown }) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status === "Completed") throw new AuctionError("The auction is completed.");
    const price = b.basePrice === undefined || b.basePrice === "" ? a.defaultBasePrice : int(b.basePrice, "Base price", 1, 1_000_000);
    let ids: ObjectId[];
    if (b.all === true) {
      ids = (await col(db, "players").find({ status: "Approved" }, { projection: { _id: 1 }, session: s }).toArray()).map((p) => p._id);
    } else {
      if (!Array.isArray(b.playerIds) || !b.playerIds.length) throw new AuctionError("Select at least one player.");
      if (b.playerIds.length > 1000) throw new AuctionError("Too many players in one request.");
      ids = b.playerIds.map((x) => oid(x, "player id"));
      const ok = await col(db, "players").find({ _id: { $in: ids }, status: "Approved" }, { projection: { _id: 1 }, session: s }).toArray();
      ids = ok.map((p) => p._id); // only Approved players can be auctioned
    }
    const have = new Set((await col(db, C.players).find({ auctionId: AUCTION_ID, playerId: { $in: ids } }, { projection: { playerId: 1 }, session: s }).toArray()).map((x) => String(x.playerId)));
    const fresh = ids.filter((i) => !have.has(String(i)));
    if (!fresh.length) throw new AuctionError("No new approved players to add.");
    const last = await col(db, C.players).find({ auctionId: AUCTION_ID }, { projection: { order: 1 }, session: s }).sort({ order: -1 }).limit(1).toArray();
    let order = (last[0]?.order ?? 0) + 1;
    const now = new Date();
    await col(db, C.players).insertMany(
      fresh.map((playerId) => ({
        auctionId: AUCTION_ID, playerId, basePrice: price, finalPrice: null, winningTeamId: null, auctionStatus: "Available",
        queue: "main", round: 1, order: order++, skipCount: 0, soldAt: null, createdAt: now, updatedAt: now,
      })),
      { session: s },
    );
    await touch(db, s);
    await audit(db, s, admin, "POOL_ADD", { count: fresh.length, basePrice: price });
    return { added: fresh.length };
  });
}

export async function setBasePrice(admin: Admin, playerId: ObjectId, price: unknown) {
  const db = await getAuctionDb();
  const p = int(price, "Base price", 1, 1_000_000);
  return runTxn(async (s) => {
    const r = await col(db, C.players).updateOne({ auctionId: AUCTION_ID, playerId, auctionStatus: "Available" }, { $set: { basePrice: p, updatedAt: new Date() } }, { session: s });
    if (!r.matchedCount) throw new AuctionError("Base price can only be changed for players who are still Available.", 409);
    await touch(db, s);
    await audit(db, s, admin, "POOL_BASE_PRICE", { playerId: String(playerId), basePrice: p });
  });
}

export async function removeFromPool(admin: Admin, playerId: ObjectId) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const r = await col(db, C.players).deleteOne({ auctionId: AUCTION_ID, playerId, auctionStatus: "Available" }, { session: s });
    if (!r.deletedCount) throw new AuctionError("Only players who are still Available can be removed from the auction.", 409);
    await touch(db, s);
    await audit(db, s, admin, "POOL_REMOVE", { playerId: String(playerId) });
  });
}

/* ------------------------------------------------------------------ auction lifecycle */

export async function startAuction(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "NotStarted") throw new AuctionError("The auction has already been started.");
    const teams = await col(db, C.teams).countDocuments({}, { session: s });
    if (teams < MIN_TEAMS_TO_START) throw new AuctionError(`At least ${MIN_TEAMS_TO_START} teams are required to start (currently ${teams}).`);
    const pool = await col(db, C.players).countDocuments({ auctionId: AUCTION_ID }, { session: s });
    if (!pool) throw new AuctionError("Add players to the auction pool first.");
    await cas(db, s, a, { status: "Live", ...IDLE_RESET, startedAt: new Date(), endedAt: null });
    await audit(db, s, admin, "AUCTION_START", { teams, pool });
  });
}

export async function pauseAuction(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live") throw new AuctionError("Only a live auction can be paused.");
    const set: Record<string, unknown> = { status: "Paused" };
    if (a.phase === "Bidding" && a.timerEndAt) { set.pausedRemainingMs = Math.max(0, a.timerEndAt.getTime() - Date.now()); set.timerEndAt = null; }
    await cas(db, s, a, set);
    await audit(db, s, admin, "AUCTION_PAUSE", { remainingMs: set.pausedRemainingMs ?? null });
  });
}

export async function resumeAuction(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Paused") throw new AuctionError("The auction is not paused.");
    const set: Record<string, unknown> = { status: "Live" };
    if (a.phase === "Bidding" && a.pausedRemainingMs != null) { set.timerEndAt = new Date(Date.now() + a.pausedRemainingMs); set.pausedRemainingMs = null; }
    await cas(db, s, a, set);
    await audit(db, s, admin, "AUCTION_RESUME");
  });
}

export async function endAuction(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live" && a.status !== "Paused") throw new AuctionError("The auction is not running.");
    if (a.phase !== "Idle") throw new AuctionError("Finish the current player (Sold / Unsold / Skip) before ending the auction.");
    await cas(db, s, a, { status: "Completed", endedAt: new Date(), ...IDLE_RESET });
    await audit(db, s, admin, "AUCTION_END");
  });
}

export async function reopenAuction(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Completed") throw new AuctionError("The auction is not completed.");
    await cas(db, s, a, { status: "Paused", endedAt: null });
    await audit(db, s, admin, "AUCTION_REOPEN");
  });
}

/* ------------------------------------------------------------------ player on the block */

export async function selectPlayer(admin: Admin, b: { playerId?: unknown; mode?: unknown; queue?: unknown }) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live") throw new AuctionError("The auction must be Live to select a player.");
    if (a.phase !== "Idle") throw new AuctionError("Finish the current player (Sold / Unsold / Skip) first.");
    const queue: QueueName = b.queue === "unsold" ? "unsold" : "main";
    let ap: any;
    if (b.playerId) {
      ap = await col(db, C.players).findOne({ auctionId: AUCTION_ID, playerId: oid(b.playerId, "player id"), auctionStatus: "Available" }, { session: s });
      if (!ap) throw new AuctionError("That player is not available for auction (already sold, unsold or on the block).", 409);
    } else {
      const filter = { auctionId: AUCTION_ID, auctionStatus: "Available", queue };
      if (b.mode === "random") {
        const n = await col(db, C.players).countDocuments(filter, { session: s });
        if (n) ap = (await col(db, C.players).find(filter, { session: s }).sort({ order: 1 }).skip(Math.floor(Math.random() * n)).limit(1).toArray())[0];
      } else {
        ap = (await col(db, C.players).find(filter, { session: s }).sort({ order: 1 }).limit(1).toArray())[0];
      }
      if (!ap) throw new AuctionError(queue === "unsold" ? "No players left in the unsold queue." : "No available players left in the main queue.", 404);
    }
    await cas(db, s, a, { phase: "Ready", currentPlayerId: ap.playerId, currentBid: 0, highestBidTeamId: null, timerEndAt: null, pausedRemainingMs: null });
    const r = await col(db, C.players).updateOne({ _id: ap._id, auctionStatus: "Available" }, { $set: { auctionStatus: "Live", updatedAt: new Date() } }, { session: s });
    if (!r.matchedCount) throw new AuctionError("That player is no longer available.", 409);
    await audit(db, s, admin, "PLAYER_SELECT", { playerId: String(ap.playerId), queue: ap.queue, basePrice: ap.basePrice });
  });
}

export async function startBidding(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live") throw new AuctionError("The auction must be Live (not paused) to open bidding.");
    if (a.phase !== "Ready") throw new AuctionError("Select a player first.");
    await cas(db, s, a, { phase: "Bidding", timerEndAt: new Date(Date.now() + a.bidTimerSeconds * 1000), pausedRemainingMs: null });
    await audit(db, s, admin, "BIDDING_START", { playerId: String(a.currentPlayerId), seconds: a.bidTimerSeconds });
  });
}

export async function adjustTimer(admin: Admin, deltaSeconds: unknown) {
  const db = await getAuctionDb();
  const d = int(deltaSeconds, "Timer change", -300, 300);
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.phase !== "Bidding") throw new AuctionError("Bidding is not open.");
    const now = Date.now();
    if (a.status === "Paused") {
      await cas(db, s, a, { pausedRemainingMs: Math.max(0, (a.pausedRemainingMs ?? 0) + d * 1000) });
    } else if (a.status === "Live") {
      const base = Math.max(now, a.timerEndAt?.getTime() ?? now);
      await cas(db, s, a, { timerEndAt: new Date(Math.max(now, base + d * 1000)) });
    } else throw new AuctionError("The auction is not running.");
    await audit(db, s, admin, "TIMER_ADJUST", { deltaSeconds: d });
  });
}

/* ------------------------------------------------------------------ bidding (team owners) */

export async function placeBid(team: { _id: ObjectId }, b: { playerId?: unknown; amount?: unknown }) {
  const db = await getAuctionDb();
  const playerId = oid(b.playerId, "player id");
  const amount = b.amount;
  if (typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) throw new AuctionError("Enter a valid bid amount (whole points).");
  return runTxn(async (s) => {
    const a = await getAuction(db, s);                                   // always validate against the latest server state
    if (a.status === "Paused") throw new AuctionError("The auction is paused.");
    if (a.status !== "Live") throw new AuctionError(a.status === "Completed" ? "The auction has ended." : "The auction has not started.");
    if (a.phase !== "Bidding" || !a.currentPlayerId) throw new AuctionError("Bidding is not open right now.");
    if (String(a.currentPlayerId) !== String(playerId)) throw new AuctionError("The player on the block has changed. Check the screen and bid again.", 409);
    const now = new Date();
    if (!a.timerEndAt || a.timerEndAt.getTime() <= now.getTime()) throw new AuctionError("Time is up for this player.");
    const ap = await col(db, C.players).findOne({ auctionId: AUCTION_ID, playerId, auctionStatus: "Live" }, { session: s });
    if (!ap) throw new AuctionError("This player is not available for bidding (already sold).", 409);
    const t = await col(db, C.teams).findOne({ _id: team._id }, { session: s });
    if (!t) throw new AuctionError("Team not found.", 404);
    if (t.playersCount >= t.playerLimit) throw new AuctionError(`Your squad is full (${t.playerLimit} players).`);
    if (a.highestBidTeamId && String(a.highestBidTeamId) === String(t._id)) throw new AuctionError("You already hold the highest bid.");
    const minBid = a.currentBid === 0 ? ap.basePrice : a.currentBid + a.minimumBidIncrement;
    if (amount < minBid) throw new AuctionError(`Minimum bid is ${minBid.toLocaleString("en-IN")} points.`, 409);
    if (amount > t.remainingPurse) throw new AuctionError(`Not enough points. You have ${t.remainingPurse.toLocaleString("en-IN")} remaining.`);

    const extendTo = a.extendOnBidSeconds > 0 ? now.getTime() + a.extendOnBidSeconds * 1000 : 0;
    const timerEndAt = new Date(Math.max(a.timerEndAt.getTime(), extendTo));
    // Conditional update: only succeeds if nobody else changed the price/leader/player/timer since we read it.
    const r = await col(db, C.auctions).updateOne(
      { _id: AUCTION_ID, version: a.version, status: "Live", phase: "Bidding", currentPlayerId: playerId, currentBid: a.currentBid, timerEndAt: { $gt: now } },
      { $set: { currentBid: amount, highestBidTeamId: t._id, timerEndAt, updatedAt: now }, $inc: { version: 1 } },
      { session: s },
    );
    if (!r.matchedCount) throw new AuctionError("Someone bid just before you. Check the new price and try again.", 409);
    await col(db, C.bids).updateMany({ auctionId: AUCTION_ID, playerId, status: "Leading" }, { $set: { status: "Outbid" } }, { session: s });
    await col(db, C.bids).insertOne({ auctionId: AUCTION_ID, playerId, teamId: t._id, bidAmount: amount, timestamp: now, status: "Leading", round: ap.round }, { session: s });
    return { currentBid: amount, timerEndAt: timerEndAt.toISOString() };
  });
}

/* ------------------------------------------------------------------ finalising a player */

async function validateBuyer(db: Db, s: ClientSession | undefined, teamId: ObjectId, amount: number) {
  const t = await col(db, C.teams).findOne({ _id: teamId }, { session: s });
  if (!t) throw new AuctionError("Team not found.", 404);
  if (t.playersCount >= t.playerLimit) throw new AuctionError(`${t.teamName} has reached its player limit.`);
  if (amount > t.remainingPurse) throw new AuctionError(`${t.teamName} does not have enough points (${t.remainingPurse}).`);
  return t;
}

async function finalizeSale(db: Db, s: ClientSession | undefined, a: AuctionDoc, admin: Admin, teamId: ObjectId, amount: number, opts: { override?: boolean; reason?: string } = {}) {
  const playerId = a.currentPlayerId!;
  const team = await validateBuyer(db, s, teamId, amount);
  const now = new Date();
  await cas(db, s, a, { ...IDLE_RESET, lastEvent: { type: "SOLD", seq: a.version + 1, playerId, teamId, amount, at: now } });
  const tr = await col(db, C.teams).updateOne(
    { _id: teamId, remainingPurse: { $gte: amount }, $expr: { $lt: ["$playersCount", "$playerLimit"] } },
    { $inc: { remainingPurse: -amount, playersCount: 1 }, $set: { updatedAt: now } },
    { session: s },
  );
  if (!tr.matchedCount) throw new AuctionError("Team purse or roster changed. Sale not recorded.", 409);
  const pr = await col(db, C.players).updateOne(
    { auctionId: AUCTION_ID, playerId, auctionStatus: "Live" },
    { $set: { auctionStatus: "Sold", finalPrice: amount, winningTeamId: teamId, soldAt: now, updatedAt: now } },
    { session: s },
  );
  if (!pr.matchedCount) throw new AuctionError("This player was already sold.", 409);
  await col(db, "players").updateOne({ _id: playerId }, { $set: { assignedTeamId: teamId, updatedAt: now } }, { session: s });
  const tx = await col(db, C.transactions).insertOne(
    { auctionId: AUCTION_ID, playerId, teamId, amount, transactionType: "Purchase", createdAt: now, adminId: admin.id, adminEmail: admin.email, ...(opts.override ? { override: true, reason: opts.reason } : {}) },
    { session: s },
  );
  // winning bid -> Won, anything else still open for this player -> Voided
  await col(db, C.bids).updateMany(
    { auctionId: AUCTION_ID, playerId, status: "Leading", teamId, bidAmount: amount }, { $set: { status: "Won" } }, { session: s });
  await col(db, C.bids).updateMany({ auctionId: AUCTION_ID, playerId, status: { $in: ["Leading", "Outbid"] } }, { $set: { status: "Voided" } }, { session: s });
  await audit(db, s, admin, opts.override ? "SALE_OVERRIDE" : "SALE", { playerId: String(playerId), teamId: String(teamId), teamName: team.teamName, amount, transactionId: String(tx.insertedId), reason: opts.reason });
}

export async function markSold(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live" && a.status !== "Paused") throw new AuctionError("The auction is not running.");
    if (a.phase !== "Bidding" || !a.currentPlayerId) throw new AuctionError("No player is open for bidding.");
    if (!a.highestBidTeamId || a.currentBid <= 0) throw new AuctionError("There is no valid bid. Mark the player Unsold instead.");
    await finalizeSale(db, s, a, admin, a.highestBidTeamId, a.currentBid);
  });
}

export async function overrideSale(admin: Admin, b: { teamId?: unknown; amount?: unknown; reason?: unknown }) {
  const db = await getAuctionDb();
  const teamId = oid(b.teamId, "team id");
  const reason = String(b.reason ?? "").trim();
  if (reason.length < 5 || reason.length > 300) throw new AuctionError("Enter a reason for the override (5-300 characters).");
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live" && a.status !== "Paused") throw new AuctionError("The auction is not running.");
    if ((a.phase !== "Bidding" && a.phase !== "Ready") || !a.currentPlayerId) throw new AuctionError("No player is on the block.");
    const ap = await col(db, C.players).findOne({ auctionId: AUCTION_ID, playerId: a.currentPlayerId, auctionStatus: "Live" }, { session: s });
    if (!ap) throw new AuctionError("Player is not live.", 409);
    const amount = int(b.amount, "Amount", ap.basePrice, 100_000_000);
    await finalizeSale(db, s, a, admin, teamId, amount, { override: true, reason });
  });
}

async function releasePlayer(admin: Admin, kind: "UNSOLD" | "SKIPPED", confirmVoid: boolean) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live" && a.status !== "Paused") throw new AuctionError("The auction is not running.");
    if (!a.currentPlayerId || a.phase === "Idle") throw new AuctionError("No player is on the block.");
    if (a.currentBid > 0 && !confirmVoid)
      throw new AuctionError("This player has live bids. Mark Sold instead, or confirm to void the bids.", 409);
    const playerId = a.currentPlayerId;
    const now = new Date();
    await cas(db, s, a, { ...IDLE_RESET, lastEvent: { type: kind, seq: a.version + 1, playerId, teamId: null, amount: 0, at: now } });
    const currentPlayer = await col(db, C.players).findOne(
      { auctionId: AUCTION_ID, playerId, auctionStatus: "Live" },
      { session: s },
    );
    if (!currentPlayer) throw new AuctionError("Player is not live.", 409);
    const set: Record<string, unknown> = { updatedAt: now };
    const update: Record<string, any> = { $set: set };
    if (kind === "UNSOLD") {
      const last = await col(db, C.players).find({ auctionId: AUCTION_ID }, { projection: { order: 1 }, session: s }).sort({ order: -1 }).limit(1).toArray();
      Object.assign(set, {
        auctionStatus: "Available",
        queue: "unsold",
        round: (currentPlayer.round || 1) + 1,
        order: (last[0]?.order ?? 0) + 1,
      });
    } else {
      const last = await col(db, C.players).find({ auctionId: AUCTION_ID }, { projection: { order: 1 }, session: s }).sort({ order: -1 }).limit(1).toArray();
      set.auctionStatus = "Available"; set.order = (last[0]?.order ?? 0) + 1; update.$inc = { skipCount: 1 };
    }
    const r = await col(db, C.players).updateOne({ _id: currentPlayer._id, auctionStatus: "Live" }, update, { session: s });
    if (!r.matchedCount) throw new AuctionError("Player is not live.", 409);
    await col(db, C.bids).updateMany({ auctionId: AUCTION_ID, playerId, status: { $in: ["Leading", "Outbid"] } }, { $set: { status: "Voided" } }, { session: s });
    await audit(db, s, admin, kind === "UNSOLD" ? "PLAYER_UNSOLD" : "PLAYER_SKIP", {
      playerId: String(playerId),
      voidedBidAmount: a.currentBid || null,
      ...(kind === "UNSOLD" ? { queue: "unsold", round: set.round } : {}),
    });
  });
}
export const markUnsold = (admin: Admin, confirmVoid = false) => releasePlayer(admin, "UNSOLD", confirmVoid);
export const skipPlayer = (admin: Admin, confirmVoid = false) => releasePlayer(admin, "SKIPPED", confirmVoid);

export async function requeueUnsold(admin: Admin, b: { playerIds?: unknown; all?: unknown; basePrice?: unknown }) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status === "Completed") throw new AuctionError("The auction is completed. Reopen it first.");
    const filter: Record<string, any> = { auctionId: AUCTION_ID, auctionStatus: "Unsold" };
    if (b.all !== true) {
      if (!Array.isArray(b.playerIds) || !b.playerIds.length) throw new AuctionError("Select at least one unsold player.");
      filter.playerId = { $in: b.playerIds.map((x) => oid(x, "player id")) };
    }
    const price = b.basePrice === undefined || b.basePrice === "" || b.basePrice === null ? null : int(b.basePrice, "Base price", 1, 1_000_000);
    const list = await col(db, C.players).find(filter, { session: s }).sort({ order: 1 }).toArray();
    if (!list.length) throw new AuctionError("No unsold players to move.");
    const last = await col(db, C.players).find({ auctionId: AUCTION_ID }, { projection: { order: 1 }, session: s }).sort({ order: -1 }).limit(1).toArray();
    let order = (last[0]?.order ?? 0) + 1;
    const now = new Date();
    for (const p of list)
      await col(db, C.players).updateOne({ _id: p._id, auctionStatus: "Unsold" }, { $set: { auctionStatus: "Available", queue: "unsold", round: (p.round || 1) + 1, order: order++, updatedAt: now, ...(price ? { basePrice: price } : {}) } }, { session: s });
    await touch(db, s);
    await audit(db, s, admin, "UNSOLD_REQUEUE", { count: list.length, basePrice: price });
    return { moved: list.length };
  });
}

export async function undoLastSale(admin: Admin) {
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    const tx = (await col(db, C.transactions).find({ auctionId: AUCTION_ID, transactionType: "Purchase", reversed: { $ne: true } }, { session: s }).sort({ createdAt: -1, _id: -1 }).limit(1).toArray())[0];
    if (!tx) throw new AuctionError("There is no sale to undo.");
    const now = new Date();
    await cas(db, s, a, { lastEvent: { type: "UNDO", seq: a.version + 1, playerId: tx.playerId, teamId: tx.teamId, amount: tx.amount, at: now } });
    const claim = await col(db, C.transactions).updateOne({ _id: tx._id, reversed: { $ne: true } }, { $set: { reversed: true } }, { session: s });
    if (!claim.matchedCount) throw new AuctionError("That sale was already reversed.", 409);
    const tr = await col(db, C.teams).updateOne({ _id: tx.teamId, playersCount: { $gte: 1 } }, { $inc: { remainingPurse: tx.amount, playersCount: -1 }, $set: { updatedAt: now } }, { session: s });
    if (!tr.matchedCount) throw new AuctionError("Could not restore the team's purse and roster.", 409);
    const pr = await col(db, C.players).updateOne({ auctionId: AUCTION_ID, playerId: tx.playerId, auctionStatus: "Sold", winningTeamId: tx.teamId }, { $set: { auctionStatus: "Available", finalPrice: null, winningTeamId: null, soldAt: null, updatedAt: now } }, { session: s });
    if (!pr.matchedCount) throw new AuctionError("Player record does not match the sale.", 409);
    await col(db, "players").updateOne({ _id: tx.playerId }, { $set: { assignedTeamId: null, updatedAt: now } }, { session: s });
    await col(db, C.bids).updateMany({ auctionId: AUCTION_ID, playerId: tx.playerId, status: "Won" }, { $set: { status: "Voided" } }, { session: s });
    await col(db, C.transactions).insertOne({ auctionId: AUCTION_ID, playerId: tx.playerId, teamId: tx.teamId, amount: tx.amount, transactionType: "Reversal", createdAt: now, adminId: admin.id, adminEmail: admin.email, refTransactionId: tx._id }, { session: s });
    await audit(db, s, admin, "SALE_UNDO", { playerId: String(tx.playerId), teamId: String(tx.teamId), amount: tx.amount, reversedTransactionId: String(tx._id) });
  });
}

/** Dry-run helper: wipes bids/sales and restores purses. Requires the typed word RESET. */
export async function resetAuction(admin: Admin, confirm: unknown) {
  if (confirm !== "RESET") throw new AuctionError('Type RESET to confirm.');
  const db = await getAuctionDb();
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    const pool = await col(db, C.players).find({ auctionId: AUCTION_ID }, { projection: { playerId: 1 }, session: s }).toArray();
    const now = new Date();
    await col(db, C.bids).deleteMany({ auctionId: AUCTION_ID }, { session: s });
    await col(db, C.transactions).deleteMany({ auctionId: AUCTION_ID }, { session: s });
    await col(db, C.players).updateMany({ auctionId: AUCTION_ID }, { $set: { auctionStatus: "Available", queue: "main", round: 1, finalPrice: null, winningTeamId: null, soldAt: null, skipCount: 0, updatedAt: now } }, { session: s });
    await col(db, C.teams).updateMany({}, { $set: { remainingPurse: a.initialPurse, playersCount: 0, updatedAt: now } }, { session: s });
    await col(db, "players").updateMany({ _id: { $in: pool.map((p) => p.playerId) } }, { $set: { assignedTeamId: null } }, { session: s });
    await cas(db, s, a, { status: "NotStarted", ...IDLE_RESET, lastEvent: null, startedAt: null, endedAt: null });
    await audit(db, s, admin, "AUCTION_RESET");
  });
}

/** Admin records a bid on behalf of a team (e.g. called out in the room). Same validation as any bid. */
export async function adminPlaceBid(admin: Admin, b: { teamId?: unknown; amount?: unknown }) {
  const db = await getAuctionDb();
  const teamId = oid(b.teamId, "team id");
  const a = await getAuction(db);
  if (!a.currentPlayerId) throw new AuctionError("No player is on the block.");
  const r = await placeBid({ _id: teamId }, { playerId: String(a.currentPlayerId), amount: b.amount });
  await audit(db, undefined, admin, "BID_ENTERED_BY_ADMIN", { playerId: String(a.currentPlayerId), teamId: String(teamId), amount: b.amount });
  return r;
}

/** Replaces the current leading bid when an admin needs to correct its recorded amount. */
export async function correctLeadingBid(admin: Admin, b: { teamId?: unknown; amount?: unknown }) {
  const db = await getAuctionDb();
  const teamId = oid(b.teamId, "team id");
  return runTxn(async (s) => {
    const a = await getAuction(db, s);
    if (a.status !== "Live") throw new AuctionError("The auction must be live to correct a bid.");
    if (a.phase !== "Bidding" || !a.currentPlayerId || !a.highestBidTeamId)
      throw new AuctionError("There is no leading bid to correct.");
    if (String(a.highestBidTeamId) !== String(teamId))
      throw new AuctionError("Only the team with the current leading bid can correct it.", 409);

    const player = await col(db, C.players).findOne(
      { auctionId: AUCTION_ID, playerId: a.currentPlayerId, auctionStatus: "Live" },
      { session: s },
    );
    if (!player) throw new AuctionError("This player is no longer available for bidding.", 409);

    const amount = int(b.amount, "Bid amount", player.basePrice, 100_000_000);
    const competitors = await col(db, C.bids).find(
      { auctionId: AUCTION_ID, playerId: a.currentPlayerId, teamId: { $ne: teamId }, status: "Outbid" },
      { projection: { bidAmount: 1 }, session: s },
    ).sort({ bidAmount: -1 }).limit(1).toArray();
    const minimum = Math.max(player.basePrice, competitors.length ? competitors[0].bidAmount + a.minimumBidIncrement : player.basePrice);
    if (amount < minimum)
      throw new AuctionError(`Corrected bid must be at least ${minimum.toLocaleString("en-IN")} points.`, 409);
    if (amount === a.currentBid) throw new AuctionError("The corrected amount must differ from the current bid.");

    const team = await col(db, C.teams).findOne({ _id: teamId }, { session: s });
    if (!team) throw new AuctionError("Team not found.", 404);
    if (amount > team.remainingPurse)
      throw new AuctionError(`Not enough points. ${team.teamName} has ${team.remainingPurse.toLocaleString("en-IN")} remaining.`);

    const now = new Date();
    const leadingBid = await col(db, C.bids).findOne(
      { auctionId: AUCTION_ID, playerId: a.currentPlayerId, teamId, status: "Leading", bidAmount: a.currentBid },
      { session: s },
    );
    if (!leadingBid) throw new AuctionError("The leading bid changed. Refresh and try again.", 409);

    await cas(db, s, a, { currentBid: amount });
    const updated = await col(db, C.bids).updateOne(
      { _id: leadingBid._id, status: "Leading", bidAmount: a.currentBid },
      { $set: { bidAmount: amount, timestamp: now } },
      { session: s },
    );
    if (!updated.matchedCount) throw new AuctionError("The leading bid changed. Refresh and try again.", 409);
    await audit(db, s, admin, "BID_CORRECTED", {
      playerId: String(a.currentPlayerId),
      teamId: String(teamId),
      teamName: team.teamName,
      previousAmount: a.currentBid,
      correctedAmount: amount,
    });
    return { previousAmount: a.currentBid, correctedAmount: amount };
  });
}

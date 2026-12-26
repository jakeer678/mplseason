import { ClientSession, Db, MongoClient } from "mongodb";
import { getDb } from "@/lib/db";
import { AUCTION_ID, C, DEFAULT_PURSE, MIN_TEAMS_TO_START, type AuctionDoc } from "./constants";

const g = globalThis as unknown as { _auctionIdx?: boolean; _auctionNoTxn?: boolean; _mongo?: Promise<MongoClient> };

/** Existing getDb() plus auction indexes and the singleton auction document. Existing db.ts is untouched. */
export async function getAuctionDb(): Promise<Db> {
  const db = await getDb();
  if (!g._auctionIdx) {
    await Promise.all([
      db.collection(C.teams).createIndex({ ownerEmail: 1 }, { unique: true }),
      db.collection(C.teams).createIndex({ teamNumber: 1 }, { unique: true }),
      db.collection(C.players).createIndex({ auctionId: 1, playerId: 1 }, { unique: true }),
      db.collection(C.players).createIndex({ auctionId: 1, auctionStatus: 1, queue: 1, order: 1 }),
      db.collection(C.bids).createIndex({ auctionId: 1, playerId: 1, timestamp: -1 }),
      db.collection(C.bids).createIndex({ teamId: 1, timestamp: -1 }),
      db.collection(C.transactions).createIndex({ auctionId: 1, createdAt: -1 }),
      db.collection(C.logs).createIndex({ auctionId: 1, at: -1 }),
    ]);
    const now = new Date();
    const seed: Omit<AuctionDoc, "_id"> = {
      auctionId: AUCTION_ID,
      name: "MPL SEASON 2 Auction",
      totalTeams: MIN_TEAMS_TO_START,
      initialPurse: DEFAULT_PURSE,
      maxPlayersPerTeam: 12,
      minimumBidIncrement: 100,
      defaultBasePrice: 500,
      bidTimerSeconds: 30,
      extendOnBidSeconds: 10,
      status: "NotStarted",
      phase: "Idle",
      currentPlayerId: null,
      currentBid: 0,
      highestBidTeamId: null,
      timerEndAt: null,
      pausedRemainingMs: null,
      lastEvent: null,
      version: 1,
      startedAt: null,
      endedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await db.collection<AuctionDoc>(C.auctions as any).updateOne({ _id: AUCTION_ID } as any, { $setOnInsert: seed } as any, { upsert: true });
    g._auctionIdx = true;
  }
  return db;
}

async function getClient(): Promise<MongoClient> {
  await getDb();
  return (await g._mongo) as MongoClient;
}

function txnUnsupported(e: any) {
  return e?.code === 20 || /Transaction numbers are only allowed on a replica set|replica set member or mongos/i.test(String(e?.message));
}

/**
 * Runs fn inside a MongoDB transaction (snapshot reads, majority writes, automatic retry on write conflicts).
 * Transactions need a replica set (MongoDB Atlas always is). On a standalone dev mongod we fall back to
 * non-transactional execution, but NEVER in production.
 */
export async function runTxn<T>(fn: (session?: ClientSession) => Promise<T>): Promise<T> {
  if (g._auctionNoTxn) return fn(undefined);
  const client = await getClient();
  const session = client.startSession();
  try {
    let result!: T;
    await session.withTransaction(
      async () => { result = await fn(session); },
      { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } },
    );
    return result;
  } catch (e) {
    if (txnUnsupported(e)) {
      if (process.env.NODE_ENV === "production") {
        throw new Error("The auction requires a MongoDB replica set (transactions). Use MongoDB Atlas or a replica-set deployment.");
      }
      console.warn("[auction] MongoDB transactions unavailable (standalone server). Running without transactions - development only.");
      g._auctionNoTxn = true;
      return fn(undefined);
    }
    throw e;
  } finally {
    await session.endSession();
  }
}

import type { ObjectId } from "mongodb";

export const AUCTION_ID = "mbcl2-s2";
export const MIN_TEAMS_TO_START = 2;
export const DEFAULT_PURSE = 10000;

export const C = {
  auctions: "auctions",
  teams: "auction_teams",
  players: "auction_players",
  bids: "auction_bids",
  transactions: "auction_transactions",
  logs: "auction_logs",
} as const;

export type AuctionStatus = "NotStarted" | "Live" | "Paused" | "Completed";
/** Idle = no player on the block, Ready = player selected but bidding not open, Bidding = bidding open (timer running or expired). */
export type AuctionPhase = "Idle" | "Ready" | "Bidding";
export type PlayerAuctionStatus = "Available" | "Live" | "Sold" | "Unsold";
export type BidStatus = "Leading" | "Outbid" | "Won" | "Voided";
export type QueueName = "main" | "unsold";

export type LastEvent = {
  type: "SOLD" | "UNSOLD" | "SKIPPED" | "UNDO";
  seq: number;
  playerId: ObjectId;
  teamId?: ObjectId | null;
  amount?: number;
  at: Date;
};

export type AuctionDoc = {
  _id: string;
  auctionId: string;
  name: string;
  totalTeams: number;
  initialPurse: number;
  maxPlayersPerTeam: number;
  minimumBidIncrement: number;
  defaultBasePrice: number;
  bidTimerSeconds: number;
  extendOnBidSeconds: number;
  status: AuctionStatus;
  phase: AuctionPhase;
  currentPlayerId: ObjectId | null;
  currentBid: number;
  highestBidTeamId: ObjectId | null;
  timerEndAt: Date | null;
  pausedRemainingMs: number | null;
  lastEvent: LastEvent | null;
  version: number;
  startedAt?: Date | null;
  endedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type TeamDoc = {
  _id: ObjectId;
  teamNumber: number;
  teamName: string;
  logoData?: any;
  logoContentType?: string;
  ownerName: string;
  ownerEmail: string;
  ownerContact: string;
  passwordHash: string;
  credVersion: number;
  initialPurse: number;
  remainingPurse: number;
  playerLimit: number;
  playersCount: number;
  createdAt: Date;
  updatedAt: Date;
};

export type AuctionPlayerDoc = {
  _id: ObjectId;
  auctionId: string;
  playerId: ObjectId;
  basePrice: number;
  finalPrice: number | null;
  winningTeamId: ObjectId | null;
  auctionStatus: PlayerAuctionStatus;
  queue: QueueName;
  round: number;
  order: number;
  skipCount: number;
  soldAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type BidDoc = {
  _id: ObjectId;
  auctionId: string;
  playerId: ObjectId;
  teamId: ObjectId;
  bidAmount: number;
  timestamp: Date;
  status: BidStatus;
  round: number;
};

export type TransactionDoc = {
  _id: ObjectId;
  auctionId: string;
  playerId: ObjectId;
  teamId: ObjectId;
  amount: number;
  transactionType: "Purchase" | "Reversal";
  createdAt: Date;
  adminId: string;
  adminEmail: string;
  override?: boolean;
  reason?: string;
  reversed?: boolean;
  refTransactionId?: ObjectId;
};

export class AuctionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

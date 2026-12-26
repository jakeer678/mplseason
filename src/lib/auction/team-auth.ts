import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { ObjectId } from "mongodb";
import { getAuctionDb } from "./db";
import { C, type TeamDoc } from "./constants";

export const TEAM_COOKIE = "mb_team";

/**
 * Team tokens are signed with a DIFFERENT key than admin tokens. The existing admin middleware only checks the
 * signature of the mb_admin cookie, so sharing a key would let a team owner copy their own token into mb_admin.
 */
const key = () => new TextEncoder().encode((process.env.TEAM_JWT_SECRET || (process.env.JWT_SECRET || "") + "::team-owner::v1"));

export const signTeamToken = (p: { teamId: string; cv: number }) =>
  new SignJWT({ ...p, aud: "team" }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("12h").sign(key());

export async function requireTeam(): Promise<TeamDoc | null> {
  if (!process.env.JWT_SECRET) return null;
  const t = cookies().get(TEAM_COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key(), { audience: "team" });
    const id = String(payload.teamId || "");
    if (!ObjectId.isValid(id)) return null;
    const team = await (await getAuctionDb()).collection<TeamDoc>(C.teams).findOne({ _id: new ObjectId(id) });
    if (!team || team.credVersion !== payload.cv) return null;
    return team;
  } catch {
    return null;
  }
}

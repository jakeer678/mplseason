import { AuctionError } from "./constants";
import { compressPlayerPhoto, hasValidPhotoSignature, MAX_PHOTO_UPLOAD_BYTES, PHOTO_MIME_TYPES } from "@/lib/player-photo";
import type { TeamInput } from "./service";

/** Reads the team form (multipart). Reuses the existing photo validation/compression pipeline for logos. */
export async function parseTeamForm(req: Request): Promise<TeamInput> {
  const f = await req.formData();
  const get = (k: string) => (f.has(k) ? String(f.get(k) ?? "") : undefined);
  const out: TeamInput = { teamName: get("teamName"), ownerName: get("ownerName"), ownerEmail: get("ownerEmail"), ownerContact: get("ownerContact") };
  const pw = get("password");
  if (pw) out.password = pw;
  const logo = f.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (!PHOTO_MIME_TYPES.includes(logo.type)) throw new AuctionError("Upload a JPG, PNG or WEBP logo.");
    if (logo.size > MAX_PHOTO_UPLOAD_BYTES) throw new AuctionError("Logo must be 3 MB or smaller.");
    const buf = Buffer.from(await logo.arrayBuffer());
    if (!hasValidPhotoSignature(buf)) throw new AuctionError("That file is not a valid image.");
    const r = await compressPlayerPhoto(buf);
    if ("error" in r) throw new AuctionError("Could not process that logo. Try a simpler or smaller image.");
    out.logo = r.data;
  }
  return out;
}

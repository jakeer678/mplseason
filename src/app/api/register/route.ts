import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { Binary } from "mongodb";
import { getDb } from "@/lib/db";
import { compressPlayerPhoto, hasValidPhotoSignature, MAX_PHOTO_UPLOAD_BYTES, PHOTO_MIME_TYPES } from "@/lib/player-photo";
import { isRegistrationClosed } from "@/lib/registration";
export const runtime = "nodejs";
const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"];
export async function POST(req: Request) {
  try {
    const db = await getDb();
    const s = await db.collection("settings").findOne({ _id: "main" as any });
    if (isRegistrationClosed(s?.closingDate))
      return NextResponse.json({ error: "Registration is closed." }, { status: 403 });
    const f = await req.formData();
    const fullName = String(f.get("fullName") || "").trim();
    const mobileNumber = String(f.get("mobileNumber") || "").trim();
    const role = String(f.get("role") || "");
    const village = String(f.get("village") || "").trim().slice(0, 80);
    const photo = f.get("photo");
    if (fullName.length < 2 || fullName.length > 80) return NextResponse.json({ error: "Enter the player's full name." }, { status: 400 });
    if (!/^[6-9]\d{9}$/.test(mobileNumber)) return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number." }, { status: 400 });
    if (!ROLES.includes(role)) return NextResponse.json({ error: "Select a player role." }, { status: 400 });
    if (!(photo instanceof File) || !PHOTO_MIME_TYPES.includes(photo.type)) return NextResponse.json({ error: "Upload a JPG, PNG or WEBP photo." }, { status: 400 });
    if (photo.size > MAX_PHOTO_UPLOAD_BYTES) return NextResponse.json({ error: "Photo must be 3 MB or smaller." }, { status: 400 });
    const buf = Buffer.from(await photo.arrayBuffer());
    if (!hasValidPhotoSignature(buf)) return NextResponse.json({ error: "That file is not a valid image." }, { status: 400 });
    const photoResult = await compressPlayerPhoto(buf);
    if ("error" in photoResult) {
      const error = photoResult.error === "invalid"
        ? "That file is not a valid image or exceeds the image dimensions limit."
        : "Could not compress this photo to the maximum stored size of 200 KB. Try a simpler or smaller image.";
      return NextResponse.json({ error }, { status: 400 });
    }
    const players = db.collection("players");
    if (await players.findOne({ mobileNumber })) return NextResponse.json({ error: "This mobile number is already registered." }, { status: 409 });
    const registrationId = "MBCL2-" + randomBytes(3).toString("hex").toUpperCase();
    const now = new Date();
    try {
      await players.insertOne({ registrationId, fullName, mobileNumber, role, village, photoData: new Binary(photoResult.data), photoContentType: "image/webp", status: "Pending", assignedTeamId: null, createdAt: now, updatedAt: now });
    } catch (e: any) {
      if (e.code === 11000) return NextResponse.json({ error: "This mobile number is already registered." }, { status: 409 });
      throw e;
    }
    return NextResponse.json({ registrationId, createdAt: now });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { Binary } from "mongodb";
import { getDb } from "@/lib/db";
import { compressPlayerPhoto, hasValidPhotoSignature, MAX_PHOTO_UPLOAD_BYTES, PHOTO_MIME_TYPES } from "@/lib/player-photo";

const ROLES = ["Batsman", "Bowler", "All-Rounder", "Wicket Keeper"];

export async function POST(req: Request) {
  const form = await req.formData();
  const fullName = String(form.get("fullName") || "").trim();
  const mobileNumber = String(form.get("mobileNumber") || "").trim();
  const role = String(form.get("role") || "");
  const village = String(form.get("village") || "").trim().slice(0, 80);
  const photo = form.get("photo");

  if (fullName.length < 2 || fullName.length > 80) return NextResponse.json({ error: "Enter the player's full name." }, { status: 400 });
  if (!/^[6-9]\d{9}$/.test(mobileNumber)) return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number." }, { status: 400 });
  if (!ROLES.includes(role)) return NextResponse.json({ error: "Select a player role." }, { status: 400 });
  if (photo !== null && !(photo instanceof File)) return NextResponse.json({ error: "Invalid photo upload." }, { status: 400 });

  let photoData: Binary | undefined;
  if (photo instanceof File && photo.size > 0) {
    if (!PHOTO_MIME_TYPES.includes(photo.type)) return NextResponse.json({ error: "Upload a JPG, PNG or WEBP photo." }, { status: 400 });
    if (photo.size > MAX_PHOTO_UPLOAD_BYTES) return NextResponse.json({ error: "Photo must be 3 MB or smaller." }, { status: 400 });
    const buffer = Buffer.from(await photo.arrayBuffer());
    if (!hasValidPhotoSignature(buffer)) return NextResponse.json({ error: "That file is not a valid image." }, { status: 400 });
    const result = await compressPlayerPhoto(buffer);
    if ("error" in result) {
      const error = result.error === "invalid"
        ? "That file is not a valid image or exceeds the image dimensions limit."
        : "Could not compress this photo to the maximum stored size of 200 KB. Try a simpler or smaller image.";
      return NextResponse.json({ error }, { status: 400 });
    }
    photoData = new Binary(result.data);
  }

  const now = new Date();
  const player = {
    registrationId: "MBCL2-" + randomBytes(3).toString("hex").toUpperCase(),
    fullName,
    mobileNumber,
    role,
    village,
    ...(photoData ? { photoData, photoContentType: "image/webp" } : {}),
    status: "Pending",
    assignedTeamId: null,
    createdAt: now,
    updatedAt: now,
  };
  try {
    await (await getDb()).collection("players").insertOne(player);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === 11000) {
      return NextResponse.json({ error: "This mobile number is already registered." }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json({ registrationId: player.registrationId, createdAt: now }, { status: 201 });
}

import sharp from "sharp";

export const MAX_PHOTO_UPLOAD_BYTES = 3 * 1024 * 1024;
export const MAX_STORED_PHOTO_BYTES = 200 * 1024;
export const PHOTO_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PIXELS = 40_000_000;

export function hasValidPhotoSignature(buffer: Buffer) {
  return (buffer[0] === 0xff && buffer[1] === 0xd8)
    || buffer.subarray(1, 4).toString() === "PNG"
    || (buffer.subarray(0, 4).toString() === "RIFF" && buffer.subarray(8, 12).toString() === "WEBP");
}

export async function compressPlayerPhoto(input: Buffer): Promise<{ data: Buffer } | { error: "invalid" | "too-large" }> {
  try {
    const metadata = await sharp(input, { limitInputPixels: MAX_PIXELS }).metadata();
    if (!metadata.width || !metadata.height) return { error: "invalid" };
  } catch {
    return { error: "invalid" };
  }

  for (let width = 1200; width >= 400; width -= 200) {
    for (let quality = 80; quality >= 50; quality -= 10) {
      const data = await sharp(input, { limitInputPixels: MAX_PIXELS })
        .rotate()
        .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
        .webp({ quality, effort: 4 })
        .toBuffer();
      if (data.length <= MAX_STORED_PHOTO_BYTES) return { data };
    }
  }
  return { error: "too-large" };
}

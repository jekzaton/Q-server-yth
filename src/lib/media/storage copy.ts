import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
// Validate the actual file signature rather than trusting its extension/MIME.
function detectMime(data: Buffer): string | null {
  if (
    data.length >= 3 &&
    data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
  )
    return "image/jpeg";
  if (
    data.length >= 8 &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    return "image/png";
  if (
    data.length >= 12 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  if (
    data.length >= 12 &&
    data.toString("ascii", 4, 8) === "ftyp" &&
    ["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "qt  "].includes(
      data.toString("ascii", 8, 12),
    )
  )
    return "video/mp4";
  if (
    data.length >= 4 &&
    data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  )
    return "video/webm";
  return null;
}

const store = path.resolve(
  process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), "storage/media"),
);
const formats: Record<
  string,
  { ext: string; kind: "image" | "video"; max: number }
> = {
  "image/jpeg": { ext: "jpg", kind: "image", max: 15 * 1024 * 1024 },
  "image/png": { ext: "png", kind: "image", max: 15 * 1024 * 1024 },
  "image/webp": { ext: "webp", kind: "image", max: 15 * 1024 * 1024 },
  "video/mp4": { ext: "mp4", kind: "video", max: 100 * 1024 * 1024 },
  "video/webm": { ext: "webm", kind: "video", max: 100 * 1024 * 1024 },
};
export class MediaUploadError extends Error {}
export async function saveMediaFile(file: File, kind: "image" | "video") {
  const max = kind === "image" ? 15 * 1024 * 1024 : 100 * 1024 * 1024;
  if (file.size === 0 || file.size > max)
    throw new MediaUploadError("ขนาดไฟล์เกินกำหนด (ภาพ 15 MB, วิดีโอ 100 MB)");
  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectMime(bytes);
  const spec = detected ? formats[detected] : undefined;
  if (!spec || spec.kind !== kind)
    throw new MediaUploadError(
      "ชนิดไฟล์ไม่รองรับ หรือไฟล์ไม่ตรงกับประเภทที่เลือก",
    );
  if (bytes.length === 0 || bytes.length > spec.max)
    throw new MediaUploadError("ขนาดไฟล์เกินกำหนด (ภาพ 15 MB, วิดีโอ 100 MB)");
  await mkdir(store, { recursive: true });
  const name = `${randomUUID()}.${spec.ext}`;
  await writeFile(path.join(store, name), bytes, { flag: "wx", mode: 0o644 });
  return name;
}
export function mediaDiskPath(filename: string) {
  if (!safeName(filename)) return null;
  return path.join(store, filename);
}
export function safeName(filename: string) {
  return /^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(filename);
}
export async function loadMediaFile(filename: string) {
  if (!safeName(filename)) return null;
  try {
    return await readFile(path.join(store, filename));
  } catch {
    return null;
  }
}

export async function deleteMediaFile(
  filename: string | null,
): Promise<boolean> {
  if (!filename) return true;

  if (!safeName(filename)) {
    console.error("[MEDIA] Invalid filename:", filename);
    return false;
  }

  const filePath = path.join(store, filename);

  try {
    await unlink(filePath);

    console.log("[MEDIA] Deleted:", filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return true;
    }

    console.error("[MEDIA] Failed to delete:", filePath, error);

    return false;
  }
}

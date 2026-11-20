import "server-only";

import { randomUUID } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";

const MB = 1024 * 1024;
const GB = 1024 * MB;

export const MEDIA_LIMITS = {
  image: 15 * MB,
  video: 1 * GB,
} as const;

type MediaKind = "image" | "video";

type MediaFormat = {
  ext: string;
  kind: MediaKind;
  max: number;
};

const store = path.resolve(
  process.env.MEDIA_STORAGE_DIR || path.join(process.cwd(), "storage/media"),
);

const formats: Record<string, MediaFormat> = {
  "image/jpeg": {
    ext: "jpg",
    kind: "image",
    max: MEDIA_LIMITS.image,
  },
  "image/png": {
    ext: "png",
    kind: "image",
    max: MEDIA_LIMITS.image,
  },
  "image/webp": {
    ext: "webp",
    kind: "image",
    max: MEDIA_LIMITS.image,
  },
  "video/mp4": {
    ext: "mp4",
    kind: "video",
    max: MEDIA_LIMITS.video,
  },
  "video/webm": {
    ext: "webm",
    kind: "video",
    max: MEDIA_LIMITS.video,
  },
};

export class MediaUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MediaUploadError";
  }
}

// ตรวจสอบชนิดไฟล์จาก File Signature
function detectMime(data: Buffer): string | null {
  // JPEG
  if (
    data.length >= 3 &&
    data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
  ) {
    return "image/jpeg";
  }

  // PNG
  if (
    data.length >= 8 &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return "image/png";
  }

  // WebP
  if (
    data.length >= 12 &&
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }

  // MP4
  if (
    data.length >= 12 &&
    data.toString("ascii", 4, 8) === "ftyp" &&
    [
      "isom",
      "iso2",
      "mp41",
      "mp42",
      "avc1",
      "M4V ",
      "qt  ",
      "dash",
      "iso5",
      "iso6",
    ].includes(data.toString("ascii", 8, 12))
  ) {
    return "video/mp4";
  }

  // WebM (EBML header)
  if (
    data.length >= 4 &&
    data.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))
  ) {
    return "video/webm";
  }

  return null;
}

// ตรวจสอบชื่อไฟล์ UUID
export function safeName(filename: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|mp4|webm)$/.test(
    filename,
  );
}

// รับ Path เฉพาะไฟล์ที่ผ่านการตรวจสอบ
export function mediaDiskPath(filename: string): string | null {
  if (!safeName(filename)) {
    return null;
  }

  return path.join(store, filename);
}

// บันทึกไฟล์รูปภาพหรือวิดีโอ
export async function saveMediaFile(
  file: File,
  kind: MediaKind,
): Promise<string> {
  const max = MEDIA_LIMITS[kind];

  // 1. ตรวจสอบขนาดไฟล์
  if (file.size === 0) {
    throw new MediaUploadError("ไฟล์ว่างเปล่า");
  }

  if (file.size > max) {
    throw new MediaUploadError(
      kind === "video" ? "วิดีโอมีขนาดเกิน 1 GB" : "รูปภาพมีขนาดเกิน 15 MB",
    );
  }

  // 2. อ่านเฉพาะ Header 32 bytes
  const header = Buffer.from(await file.slice(0, 32).arrayBuffer());

  // 3. ตรวจสอบ File Signature
  const detected = detectMime(header);

  const spec = detected ? formats[detected] : undefined;

  if (!spec || spec.kind !== kind) {
    throw new MediaUploadError(
      "ชนิดไฟล์ไม่รองรับ หรือไฟล์ไม่ตรงกับประเภทที่เลือก",
    );
  }

  // 4. เก็บค่าที่ตรวจสอบแล้ว
  // ป้องกัน TypeScript แจ้ง spec possibly undefined
  const maxFileSize: number = spec.max;
  const extension: string = spec.ext;

  // 5. สร้างโฟลเดอร์สำหรับเก็บไฟล์
  await mkdir(store, { recursive: true });

  // สร้างชื่อไฟล์ใหม่ด้วย UUID
  const name = `${randomUUID()}.${extension}`;
  const destination = path.join(store, name);

  try {
    // 6. อ่านไฟล์เป็น Stream
    const source = Readable.fromWeb(
      file.stream() as unknown as NodeReadableStream,
    );

    let written = 0;

    // 7. จำกัดขนาดข้อมูลระหว่างเขียน
    async function* limitStream() {
      for await (const chunk of source) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);

        written += buffer.length;

        if (written > maxFileSize) {
          throw new MediaUploadError("ขนาดไฟล์เกินกำหนด");
        }

        yield buffer;
      }
    }

    // 8. เขียนไฟล์ลงดิสก์แบบ Stream
    await pipeline(
      Readable.from(limitStream()),
      createWriteStream(destination, {
        flags: "wx",
        mode: 0o644,
      }),
    );

    // 9. ตรวจสอบว่าเขียนไฟล์ครบ
    if (written !== file.size) {
      throw new MediaUploadError("ข้อมูลไฟล์ไม่ครบ กรุณาอัปโหลดใหม่");
    }

    console.log(
      "[MEDIA STORAGE] Uploaded:",
      name,
      `${(written / MB).toFixed(2)} MB`,
    );

    return name;
  } catch (error) {
    // ลบไฟล์ที่อัปโหลดไม่สมบูรณ์
    try {
      await unlink(destination);
    } catch (cleanupError) {
      if ((cleanupError as NodeJS.ErrnoException).code !== "ENOENT") {
        console.error("[MEDIA STORAGE] Cleanup failed:", cleanupError);
      }
    }

    throw error;
  }
}

// โหลดไฟล์จาก Storage
export async function loadMediaFile(filename: string): Promise<Buffer | null> {
  const filePath = mediaDiskPath(filename);

  if (!filePath) {
    return null;
  }

  try {
    return await readFile(filePath);
  } catch {
    return null;
  }
}

// ลบไฟล์เก่า
export async function deleteMediaFile(
  filename: string | null,
): Promise<boolean> {
  if (!filename) {
    return true;
  }

  const filePath = mediaDiskPath(filename);

  if (!filePath) {
    console.error("[MEDIA STORAGE] Invalid filename:", filename);

    return false;
  }

  try {
    await unlink(filePath);

    console.log("[MEDIA STORAGE] Deleted file:", filePath);

    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return true;
    }

    console.error("[MEDIA STORAGE] Delete failed:", filePath, error);

    return false;
  }
}

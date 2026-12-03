import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { cleanupQueueVoiceCacheIfNeeded } from "./queue-voice-cleanup";

const CACHE_DIR = path.resolve(
  process.env.QUEUE_VOICE_CACHE_DIR ||
    path.join(process.cwd(), "storage", "queue-voice-cache"),
);

const VOICE = "google-th-TH";
const VOICE_VERSION = "google-tts-v2";

const pending = new Map<string, Promise<Buffer>>();

const THAI_DIGITS: Record<string, string> = {
  "0": "ศูนย์",
  "1": "หนึ่ง",
  "2": "สอง",
  "3": "สาม",
  "4": "สี่",
  "5": "ห้า",
  "6": "หก",
  "7": "เจ็ด",
  "8": "แปด",
  "9": "เก้า",
};

export function queueNumberToThai(queueNumber: string): string {
  const number = String(queueNumber ?? "").trim();

  if (!/^\d{1,12}$/.test(number)) {
    throw new Error("หมายเลขคิวต้องเป็นตัวเลข 1–12 หลัก");
  }

  return [...number].map((digit) => THAI_DIGITS[digit]).join(" ");
}

export function queueAnnouncementParts(queueNumber: string, roomName: string) {
  const number = queueNumberToThai(queueNumber);

  const room = String(roomName ?? "")
    .replace(/\s+/g, " ")
    .trim();

  const location =
    room && !room.startsWith("รอระบุ") ? room : "จุดบริการที่กำหนด";

  return {
    number: `ขอเชิญหมายเลข ${number}`,
    location: `ที่จุดบริการ ${location} ค่ะ`,
  };
}

export function queueAnnouncement(
  queueNumber: string,
  roomName: string,
): string {
  const parts = queueAnnouncementParts(queueNumber, roomName);
  return `${parts.number} ... ${parts.location}`;
}

async function fetchGoogleTTSBuffer(text: string): Promise<Buffer> {
  const url = new URL("https://translate.google.com/translate_tts");
  url.searchParams.set("ie", "UTF-8");
  url.searchParams.set("q", text);
  url.searchParams.set("tl", "th");
  url.searchParams.set("client", "tw-ob");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);

  try {
    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Google TTS HTTP ${res.status}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateThaiAudio(rawText: string): Promise<Buffer> {
  const text = String(rawText ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (!text || text.length > 200) {
    throw new Error("ข้อความต้องมีความยาว 1–200 ตัวอักษร");
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new Error("ข้อความมีอักขระที่ไม่รองรับ");
  }

  await cleanupQueueVoiceCacheIfNeeded();

  const digest = createHash("sha256")
    .update(`${VOICE}|${VOICE_VERSION}|${text}`)
    .digest("hex");
  const destination = path.join(CACHE_DIR, `${digest}.mp3`);

  const inProgress = pending.get(digest);
  if (inProgress) return inProgress;

  try {
    const cachedAudio = await readFile(destination);
    if (cachedAudio.length >= 100) return cachedAudio;
    await unlink(destination).catch(() => undefined);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }

  const task = (async (): Promise<Buffer> => {
    await mkdir(CACHE_DIR, { recursive: true });
    const temp = path.join(CACHE_DIR, `${digest}.${randomUUID()}.tmp.mp3`);

    try {
      const audio = await fetchGoogleTTSBuffer(text);
      if (audio.length < 100) {
        throw new Error("บริการเสียงส่งข้อมูลไม่ครบ");
      }

      await writeFile(temp, audio);
      await rename(temp, destination);
      return audio;
    } finally {
      await unlink(temp).catch(() => undefined);
    }
  })();

  pending.set(digest, task);
  try {
    return await task;
  } finally {
    if (pending.get(digest) === task) pending.delete(digest);
  }
}

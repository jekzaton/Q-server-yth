import "server-only";

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { EdgeTTS } from "node-edge-tts";
import { cleanupQueueVoiceCacheIfNeeded } from "./queue-voice-cleanup";

// =========================================
// CONFIG
// =========================================
const CACHE_DIR = path.resolve(
  process.env.QUEUE_VOICE_CACHE_DIR ||
    path.join(process.cwd(), "storage", "queue-voice-cache"),
);

const VOICE = "th-TH-PremwadeeNeural";
const VOICE_RATE = "-25%";
// Bump when changing pronunciation or speed to regenerate cached speech.
const VOICE_VERSION = "thai-digits-real-pause-v4";

// Deduplicate concurrent synthesis of the same announcement in one process.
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

// แบ่งเสียงเป็น 2 ช่วง เพื่อพักจริงก่อนอ่านชื่อห้อง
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

// คงไว้เพื่อรองรับ API/โค้ดเก่าที่ต้องการประโยคเดียว
export function queueAnnouncement(
  queueNumber: string,
  roomName: string,
): string {
  const parts = queueAnnouncementParts(queueNumber, roomName);

  return `${parts.number} ... ${parts.location}`;
}

/**
 * Return cached MP3 or synthesize it with Edge TTS and cache it.
 * New texts require network access to the Edge TTS service.
 */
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

  // Cleanup only after input validation; the cleanup module throttles execution.
  await cleanupQueueVoiceCacheIfNeeded();

  const digest = createHash("sha256")
    .update(`${VOICE}|${VOICE_RATE}|${VOICE_VERSION}|${text}`)
    .digest("hex");
  const destination = path.join(CACHE_DIR, `${digest}.mp3`);

  // Check a pending task before hitting the disk to avoid reading half-written files.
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
      const tts = new EdgeTTS({
        voice: VOICE,
        lang: "th-TH",
        outputFormat: "audio-24khz-48kbitrate-mono-mp3",
        rate: VOICE_RATE,
        pitch: "+0Hz",
        volume: "+0%",
        timeout: 20_000,
      });

      await tts.ttsPromise(text, temp);
      const audio = await readFile(temp);
      if (audio.length < 100) {
        throw new Error("บริการเสียงส่งข้อมูลไม่ครบ");
      }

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

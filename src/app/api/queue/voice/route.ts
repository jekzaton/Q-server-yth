import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { execFile } from "child_process";
import { promisify } from "util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const execFileAsync = promisify(execFile);

const PRIMARY_CACHE_DIR = path.join(
  process.cwd(),
  "storage",
  "queue-voice-cache",
);
const FALLBACK_CACHE_DIR = path.join("/tmp", "queue-voice-cache");

const THAI_DIGIT_WORDS: Record<string, string> = {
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

const THAI_LETTER_WORDS: Record<string, string> = {
  A: "เอ",
  B: "บี",
  C: "ซี",
  D: "ดี",
  E: "อี",
  F: "เอฟ",
  G: "จี",
  H: "เอช",
  I: "ไอ",
  J: "เจ",
  K: "เค",
  L: "แอล",
  M: "เอ็ม",
  N: "เอ็น",
  O: "โอ",
  P: "พี",
  Q: "คิว",
  R: "อาร์",
  S: "เอส",
  T: "ที",
  U: "ยู",
  V: "วี",
  W: "ดับเบิลยู",
  X: "เอ็กซ์",
  Y: "วาย",
  Z: "แซด",
};

function buildNaturalThaiQueuePhrase(
  queueNumber: string,
  servicePointName: string,
): string {
  const spelledQueue = queueNumber
    .trim()
    .toUpperCase()
    .split("")
    .map((char) => {
      if (THAI_DIGIT_WORDS[char]) return THAI_DIGIT_WORDS[char];
      if (THAI_LETTER_WORDS[char]) return THAI_LETTER_WORDS[char];
      if (char === "-" || char === "/") return "ขีด";
      return char;
    })
    .filter(Boolean)
    .join(" ");

  const cleanServicePoint = servicePointName
    .trim()
    .replace(/^(เชิญที่\s*)?(จุดบริการ|ช่องบริการ)\s*/g, "");

  return `คิวที่  ${spelledQueue} , เชิญที่จุดบริการ , ${cleanServicePoint} , ค่ะ`;
}

function resolveWritableCacheDir(): string {
  for (const dir of [PRIMARY_CACHE_DIR, FALLBACK_CACHE_DIR]) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.accessSync(dir, fs.constants.W_OK);
      return dir;
    } catch {
      // ลองโฟลเดอร์สำรองถัดไปหากติดสิทธิ์ Permission ใน Docker
    }
  }
  return FALLBACK_CACHE_DIR;
}

async function generateGoogleTTS(phrase: string): Promise<Buffer | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=th&q=${encodeURIComponent(
      phrase,
    )}`;
    const res = await fetch(ttsUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Referer: "https://translate.google.com/",
      },
    });

    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 256 ? buf : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function generateOfflineEspeakTTS(
  phrase: string,
  hash: string,
): Promise<Buffer | null> {
  const outWav = path.join("/tmp", `${hash}.wav`);
  try {
    await execFileAsync("espeak-ng", [
      "-v",
      "th",
      "-s",
      "135",
      "-p",
      "55",
      "-w",
      outWav,
      phrase,
    ]);
    if (fs.existsSync(outWav)) {
      const buf = fs.readFileSync(outWav);
      fs.unlink(outWav, () => {});
      return buf.length > 256 ? buf : null;
    }
    return null;
  } catch {
    return null;
  }
}

function buildAudioResponse(buffer: Buffer, contentType: string): NextResponse {
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const queue = searchParams.get("queue") ?? "";
  const servicePoint = searchParams.get("servicePoint") ?? "ช่องบริการ";
  const customText = searchParams.get("text") ?? "";

  if (!queue && !customText) {
    return NextResponse.json(
      { error: "Missing queue or text parameter" },
      { status: 400 },
    );
  }

  const phrase =
    customText.trim().length > 0
      ? customText.trim()
      : buildNaturalThaiQueuePhrase(queue, servicePoint);

  const hash = crypto.createHash("sha256").update(`v3:${phrase}`).digest("hex");

  const cacheDir = resolveWritableCacheDir();
  const cachedMp3 = path.join(cacheDir, `${hash}.mp3`);
  const cachedWav = path.join(cacheDir, `${hash}.wav`);

  // 1. คืนค่าจาก Cache ทันทีถ้ามีไฟล์อยู่แล้ว
  if (fs.existsSync(cachedMp3)) {
    return buildAudioResponse(fs.readFileSync(cachedMp3), "audio/mpeg");
  }

  if (fs.existsSync(cachedWav)) {
    return buildAudioResponse(fs.readFileSync(cachedWav), "audio/wav");
  }

  // 2. ลองสร้างเสียงจาก Google TTS ก่อน
  const mp3Buffer = await generateGoogleTTS(phrase);
  if (mp3Buffer) {
    try {
      fs.writeFileSync(cachedMp3, mp3Buffer);
    } catch {
      // ข้ามการเขียนลงดิสก์หากติดสิทธิ์ แต่ยังส่งเสียงกลับไปเล่นได้ทันที
    }
    return buildAudioResponse(mp3Buffer, "audio/mpeg");
  }

  // 3. สำรอง: สร้างเสียง Offline ด้วย espeak-ng ภายใน Docker Container
  const wavBuffer = await generateOfflineEspeakTTS(phrase, hash);
  if (wavBuffer) {
    try {
      fs.writeFileSync(cachedWav, wavBuffer);
    } catch {
      // ignore write error
    }
    return buildAudioResponse(wavBuffer, "audio/wav");
  }

  // 4. หาก Server สร้างเสียงไม่ได้ ให้ส่ง 204 เพื่อให้ Frontend สลับไปใช้เสียงของเบราว์เซอร์ทันที
  return new NextResponse(null, { status: 204 });
}

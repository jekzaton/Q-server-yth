import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

type Announcement = {
  id: string;
  servicePointId: string;
  text: string;
  createdAt: string;
};

const store = path.resolve(
  process.env.QUEUE_VOICE_CACHE_DIR ||
    path.join(process.cwd(), "storage", "queue-voice-cache"),
);

function announcementPath(servicePointId: string) {
  if (!/^\d{1,10}$/.test(servicePointId))
    throw new Error("servicePointId ไม่ถูกต้อง");
  return path.join(store, `announcement-${servicePointId}.json`);
}

export async function readAnnouncement(
  servicePointId: string,
): Promise<Announcement | null> {
  try {
    const contents = await readFile(announcementPath(servicePointId), "utf8");
    return JSON.parse(contents) as Announcement;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function broadcastAnnouncement(
  servicePointId: string,
  rawText: string,
): Promise<Announcement> {
  if (!/^\d{1,10}$/.test(servicePointId))
    throw new Error("servicePointId ไม่ถูกต้อง");
  const text = rawText.replace(/\s+/g, " ").trim();
  if (!text || text.length > 200)
    throw new Error("ข้อความต้องมีความยาว 1–200 ตัวอักษร");
  const record: Announcement = {
    id: randomUUID(),
    servicePointId,
    text,
    createdAt: new Date().toISOString(),
  };
  await mkdir(store, { recursive: true });
  const temp = path.join(
    store,
    `announcement-${servicePointId}-${randomUUID()}.tmp`,
  );
  try {
    await writeFile(temp, JSON.stringify(record), { flag: "wx", mode: 0o600 });
    await rename(temp, announcementPath(servicePointId));
  } finally {
    await unlink(temp).catch(() => undefined);
  }
  return record;
}

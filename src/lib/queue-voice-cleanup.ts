import "server-only";

import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

const CACHE_DIR = path.resolve(
  process.env.QUEUE_VOICE_CACHE_DIR ||
    path.join(process.cwd(), "storage", "queue-voice-cache"),
);

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_BYTES = 250 * 1024 * 1024;
const CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;
// Don't touch freshly created audio; other clients may still be receiving it.
const MIN_AGE_TO_REMOVE_MS = 2 * 60 * 1000;

let lastCheck = 0;
let cleanupPromise: Promise<void> | null = null;

async function cleanup(): Promise<void> {
  let names: string[];
  try {
    names = await readdir(CACHE_DIR);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }

  const now = Date.now();
  const files: { path: string; size: number; mtimeMs: number }[] = [];
  for (const name of names) {
    // Only generated, finalized SHA256 filenames. Never touch temp files.
    if (!/^[a-f0-9]{64}\.mp3$/.test(name)) continue;
    const filename = path.join(CACHE_DIR, name);
    try {
      const info = await stat(filename);
      if (info.isFile()) {
        files.push({ path: filename, size: info.size, mtimeMs: info.mtimeMs });
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }

  const remove = async (filename: string) => {
    try {
      await unlink(filename);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return true;
      console.error("[Queue Voice Cache] Cannot remove", filename, error);
      return false;
    }
  };

  let total = files.reduce((sum, file) => sum + file.size, 0);
  files.sort((a, b) => a.mtimeMs - b.mtimeMs);

  for (const file of files) {
    const age = now - file.mtimeMs;
    if (age < MIN_AGE_TO_REMOVE_MS) continue;
    if (age > MAX_AGE_MS || total > MAX_BYTES) {
      if (await remove(file.path)) total -= file.size;
    }
  }
}

/** Runs at most once every 6 hours per Node.js process, on an incoming voice request. */
export async function cleanupQueueVoiceCacheIfNeeded(): Promise<void> {
  if (cleanupPromise) return cleanupPromise;
  if (Date.now() - lastCheck < CLEANUP_INTERVAL_MS) return;
  lastCheck = Date.now();
  cleanupPromise = cleanup()
    .catch((error) => {
      console.error("[Queue Voice Cache] Cleanup failed", error);
    })
    .finally(() => {
      cleanupPromise = null;
    });
  return cleanupPromise;
}

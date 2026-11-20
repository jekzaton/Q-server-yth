import { open } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { mediaDiskPath } from "@/lib/media/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
};

const CHUNK_SIZE = 256 * 1024;

/** Read lazily; cancellation never writes to a closed ReadableStream controller. */
function fileStream(
  handle: FileHandle,
  start: number,
  end: number,
): ReadableStream<Uint8Array> {
  let position = start;
  let cancelled = false;
  let closed = false;

  async function closeHandle() {
    if (closed) return;
    closed = true;
    await handle.close().catch(() => undefined);
  }

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (cancelled || closed) return;
      if (position > end) {
        controller.close();
        await closeHandle();
        return;
      }
      const length = Math.min(CHUNK_SIZE, end - position + 1);
      const buffer = Buffer.allocUnsafe(length);
      try {
        const { bytesRead } = await handle.read(buffer, 0, length, position);
        if (cancelled || closed) return;
        if (bytesRead === 0) {
          controller.close();
          await closeHandle();
          return;
        }
        position += bytesRead;
        controller.enqueue(
          new Uint8Array(buffer.buffer, buffer.byteOffset, bytesRead),
        );
        if (position > end) {
          controller.close();
          await closeHandle();
        }
      } catch (err) {
        if (!cancelled && !closed) {
          try {
            controller.error(err);
          } catch {
            /* already cancelled */
          }
        }
        await closeHandle();
      }
    },
    async cancel() {
      cancelled = true;
      await closeHandle();
    },
  });
}

function invalidRange(size: number) {
  return new Response(null, {
    status: 416,
    headers: { "Content-Range": `bytes */${size}`, "Accept-Ranges": "bytes" },
  });
}

export async function GET(
  req: Request,
  ctx: { params: Promise<{ filename: string }> },
) {
  const { filename } = await ctx.params;
  const diskPath = mediaDiskPath(filename);
  if (!diskPath) return new Response("Not found", { status: 404 });

  let handle: FileHandle;
  try {
    handle = await open(diskPath, "r");
  } catch {
    return new Response("Not found", { status: 404 });
  }

  try {
    const info = await handle.stat();
    if (!info.isFile()) {
      await handle.close();
      return new Response("Not found", { status: 404 });
    }
    const size = info.size;
    const ext = filename.split(".").pop()?.toLowerCase() ?? "";
    const headers = new Headers({
      "Content-Type": MIME[ext] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    });

    if (size === 0) {
      await handle.close();
      headers.set("Content-Length", "0");
      return new Response(null, { status: 200, headers });
    }

    let start = 0;
    let end = size - 1;
    const range = req.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) {
        await handle.close();
        return invalidRange(size);
      }
      if (!match[1]) {
        const suffix = Number(match[2]);
        if (!Number.isSafeInteger(suffix) || suffix <= 0) {
          await handle.close();
          return invalidRange(size);
        }
        start = Math.max(0, size - suffix);
      } else {
        start = Number(match[1]);
        if (match[2]) end = Number(match[2]);
      }
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start >= size ||
        start > end ||
        end < 0
      ) {
        await handle.close();
        return invalidRange(size);
      }
      end = Math.min(end, size - 1);
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    }
    headers.set("Content-Length", String(end - start + 1));
    return new Response(fileStream(handle, start, end), {
      status: range ? 206 : 200,
      headers,
    });
  } catch (error) {
    await handle.close().catch(() => undefined);
    console.error("[MEDIA STREAM]", error);
    return new Response("Failed to read media", { status: 500 });
  }
}

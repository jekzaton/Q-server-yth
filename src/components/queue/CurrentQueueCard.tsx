"use client";

import { useEffect, useRef, useState } from "react";
import { DoorOpen, Megaphone, BellRing } from "lucide-react";
import type { QueueItem } from "@/types/queueType";

interface CurrentQueueCardProps {
  current: QueueItem | null;
  servicePointName?: string | null;
  queueTime?: (value: string) => string;
}

const FLASH_DURATION_MS = 6000;

function getQueueKey(item: QueueItem): string {
  return [
    item.queueNumber?.trim() ?? "",
    item.roomName?.trim() ?? "",
    item.calledAt ?? "",
  ].join("|");
}

export default function CurrentQueueCard({ current }: CurrentQueueCardProps) {
  const [flashing, setFlashing] = useState(false);

  // ใช้จำคิวก่อนหน้า เพื่อไม่ให้กระพริบทุกครั้งที่ Polling
  const previousQueueRef = useRef<string | null>(null);

  const hasQueue = Boolean(current);
  const queueNumber = current?.queueNumber?.trim() || "—";

  const serviceDesk = current?.roomName?.trim() || "รอระบุจุดบริการ";

  const queueKey = current ? getQueueKey(current) : null;

  useEffect(() => {
    // ยังไม่มีคิว หรือกำลังเปลี่ยนจุดบริการ
    if (!queueKey) {
      previousQueueRef.current = null;
      return;
    }

    // ครั้งแรกหลังเปิดหน้าเว็บ ไม่ต้องกระพริบ
    if (previousQueueRef.current === null) {
      previousQueueRef.current = queueKey;
      return;
    }

    // ข้อมูลคิวเดิม ไม่ต้องกระพริบอีก
    if (previousQueueRef.current === queueKey) return;

    // พบการเรียกคิวใหม่
    previousQueueRef.current = queueKey;

    setFlashing(true);

    console.info("[QUEUE CARD] New queue:", queueKey);

    const timer = window.setTimeout(() => {
      setFlashing(false);
    }, FLASH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [queueKey]);

  return (
    <article
      aria-label="คิวที่เรียกล่าสุด"
      className={`
        @container relative isolate w-full min-w-0
        overflow-hidden rounded-[24px]
        bg-gradient-to-br
        from-[#064b77] via-[#07718b] to-[#009c91]
        text-white
        shadow-[0_14px_32px_-15px_rgba(0,83,108,.45)]
        transition-all duration-300

        ${
          flashing
            ? "ring-4 ring-yellow-300 shadow-[0_0_35px_rgba(250,204,21,.5)]"
            : ""
        }
      `}
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -right-20 -top-24
          h-56 w-56 rounded-full
          border-[36px] border-white/[0.05]
        "
      />

      {/* HEADER */}
      <div className="relative flex items-center justify-between gap-2 border-b border-white/15 px-4 py-3 @sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`
              flex h-9 w-9 shrink-0 items-center
              justify-center rounded-xl
              ${flashing ? "bg-yellow-300 text-slate-900" : "bg-white/15"}
            `}
          >
            {flashing ? (
              <BellRing size={20} className="animate-pulse" />
            ) : (
              <Megaphone size={20} />
            )}
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-black leading-tight @sm:text-base">
              คิวที่เรียกล่าสุด
            </h3>

            <p className="mt-0.5 text-[9px] font-semibold tracking-wider text-teal-100/80">
              CURRENTLY SERVING
            </p>
          </div>
        </div>

        <span
          className={`
            inline-flex shrink-0 items-center gap-1.5
            rounded-full border px-2.5 py-1.5
            text-[10px] font-bold

            ${
              flashing
                ? "border-yellow-200 bg-yellow-300 text-slate-900"
                : "border-white/15 bg-white/10 text-white"
            }
          `}
        >
          <span
            className={`
              h-2 w-2 rounded-full
              ${
                flashing
                  ? "animate-pulse bg-orange-600"
                  : hasQueue
                    ? "bg-emerald-300"
                    : "bg-slate-300"
              }
            `}
          />

          {flashing ? "NEW CALL" : hasQueue ? "NOW SERVING" : "WAITING"}
        </span>
      </div>

      {/* QUEUE NUMBER */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="relative px-4 pb-3 pt-4 text-center"
      >
        <p className="text-[11px] font-bold tracking-[.15em] text-teal-100">
          หมายเลขคิว
        </p>

        <div
          key={`${queueNumber}-${current?.calledAt ?? ""}`}
          className={`
            queue-number mx-auto mt-2 max-w-full
            break-words rounded-2xl px-3 py-2
            text-[clamp(4rem,18cqw,7rem)]
            font-black leading-none
            tracking-tight tabular-nums
            transition-colors duration-200

            ${
              flashing
                ? "animate-pulse bg-yellow-300/20 text-yellow-200 ring-2 ring-yellow-300"
                : "text-white"
            }
          `}
        >
          {queueNumber}
        </div>

        {flashing && (
          <div className="mt-3 flex items-center justify-center gap-2 text-sm font-extrabold text-yellow-200">
            <BellRing size={18} className="animate-pulse" />
            กำลังเรียกคิว
          </div>
        )}
      </div>

      {/* SERVICE DESK */}
      <div
        className={`
          relative mx-3 mb-3 rounded-2xl
          border px-4 py-3 text-center
          shadow-lg transition-all duration-300
          @sm:mx-4

          ${
            flashing
              ? "border-yellow-300 bg-yellow-100 ring-2 ring-yellow-300/70"
              : "border-white/30 bg-[#eafff9]"
          }
        `}
      >
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
          <DoorOpen size={17} className="text-teal-700" />
          จุดบริการ / โต๊ะ
        </div>

        <p
          title={hasQueue ? serviceDesk : "รอเรียกคิว"}
          className="
            mt-1.5 max-w-full break-words
            text-[clamp(1.7rem,6.5cqw,2.6rem)]
            font-black leading-tight
            tracking-tight text-[#066b75]
          "
        >
          {hasQueue ? serviceDesk : "รอเรียกคิว"}
        </p>
      </div>
    </article>
  );
}

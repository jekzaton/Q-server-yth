"use client";

import { useEffect, useRef, useState } from "react";
import { BellRing, Clock3, DoorOpen, Megaphone, Sparkles } from "lucide-react";
import type { QueueItem } from "@/types/queueType";

interface CurrentQueueCardProps {
  current: QueueItem | null;
  servicePointName?: string | null;
  queueTime?: (value: string) => string;
}

const FLASH_DURATION_MS = 6500;

function getQueueKey(item: QueueItem): string {
  return [
    item.queueNumber?.trim() ?? "",
    item.roomName?.trim() ?? "",
    item.calledAt ?? "",
  ].join("|");
}

export default function CurrentQueueCard({
  current,
  queueTime,
}: CurrentQueueCardProps) {
  const [flashing, setFlashing] = useState(false);
  const [flashCycle, setFlashCycle] = useState(0);

  // จำคิวก่อนหน้า เพื่อไม่ให้กระพริบซ้ำทุกครั้งที่ Polling วนรอบเดิม
  const previousQueueRef = useRef<string | null>(null);

  const hasQueue = Boolean(current && current.queueNumber?.trim() !== "—");
  const queueNumber = current?.queueNumber?.trim() || "—";
  const serviceDesk = current?.roomName?.trim() || "รอระบุจุดบริการ";
  const calledTimeText =
    hasQueue && current?.calledAt && queueTime
      ? queueTime(current.calledAt)
      : null;

  const queueKey = current ? getQueueKey(current) : null;

  useEffect(() => {
    if (!queueKey) {
      previousQueueRef.current = null;
      setFlashing(false);
      return;
    }

    // เปิดหน้าเว็บครั้งแรก: บันทึกค่าเริ่มต้นโดยยังไม่กระพริบ
    if (previousQueueRef.current === null) {
      previousQueueRef.current = queueKey;
      return;
    }

    // คิวเดิมเวลาเดิม: ไม่กระพริบซ้ำ
    if (previousQueueRef.current === queueKey) return;

    // พบการเรียกคิวใหม่ หรือกดเรียกซ้ำ (calledAt อัปเดต)
    previousQueueRef.current = queueKey;
    setFlashCycle((c) => c + 1);
    setFlashing(true);

    const timer = window.setTimeout(() => {
      setFlashing(false);
    }, FLASH_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [queueKey]);

  return (
    <article
      aria-label="คิวที่เรียกล่าสุด"
      className={`
        @container relative isolate flex w-full min-w-0 flex-col justify-between
        overflow-hidden rounded-[26px]
        bg-gradient-to-br from-[#053f66] via-[#076c87] to-[#00968c]
        text-white
        transition-all duration-300
        ${
          flashing
            ? "ring-4 ring-amber-300 shadow-[0_0_45px_rgba(251,191,36,0.65)] scale-[1.005]"
            : "ring-1 ring-inset ring-white/20 shadow-[0_16px_36px_-14px_rgba(5,63,102,0.5)]"
        }
      `}
    >
      {/* ลวดลายวงกลมตกแต่งพื้นหลัง + แสง Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 -z-10 h-60 w-60 rounded-full border-[36px] border-white/[0.06]"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -z-10 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-opacity duration-500 ${
          flashing ? "bg-amber-300/35 opacity-100" : "bg-teal-300/15 opacity-70"
        }`}
      />

      {/* แถบแสงกระพริบเตือนด้านบนสุดเมื่อเรียกคิวใหม่ */}
      {flashing && (
        <div
          aria-hidden="true"
          className="h-1.5 w-full animate-pulse bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200"
        />
      )}

      {/* HEADER */}
      <div className="relative flex items-center justify-between gap-2 border-b border-white/15 bg-black/10 px-4 py-3 backdrop-blur-xs @sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
            {flashing && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-xl bg-amber-300/60"
              />
            )}
            <span
              className={`relative flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-300 ${
                flashing
                  ? "bg-amber-300 text-slate-950 shadow-md"
                  : "bg-white/15 text-white ring-1 ring-inset ring-white/20"
              }`}
            >
              {flashing ? (
                <BellRing
                  size={20}
                  strokeWidth={2.4}
                  className="animate-bounce"
                />
              ) : (
                <Megaphone size={20} strokeWidth={2.2} />
              )}
            </span>
          </div>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-black leading-tight @sm:text-base">
              คิวที่เรียกล่าสุด
            </h3>
            <p className="mt-0.5 text-[10px] font-bold tracking-[0.1em] text-teal-100/80">
              CURRENTLY SERVING
            </p>
          </div>
        </div>

        {/* สถานะมุมขวาบน */}
        <span
          className={`
            inline-flex shrink-0 items-center gap-1.5
            rounded-full border px-3 py-1.5
            text-[11px] font-extrabold tracking-wide transition-all duration-300
            ${
              flashing
                ? "border-amber-200 bg-amber-300 text-slate-950 shadow-[0_0_16px_rgba(252,211,77,0.7)]"
                : "border-white/20 bg-white/10 text-white backdrop-blur-xs"
            }
          `}
        >
          <span
            className={`
              h-2 w-2 rounded-full
              ${
                flashing
                  ? "animate-ping bg-red-600"
                  : hasQueue
                    ? "bg-emerald-300 shadow-[0_0_8px_#6ee7b7]"
                    : "bg-slate-300"
              }
            `}
          />
          {flashing ? "เรียกคิวใหม่" : hasQueue ? "NOW SERVING" : "WAITING"}
        </span>
      </div>

      {/* QUEUE NUMBER DISPLAY */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="relative flex flex-1 flex-col items-center justify-center px-4 py-4 text-center"
      >
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-[11px] font-extrabold tracking-[0.16em] text-teal-50 ring-1 ring-inset ring-white/15">
          <span>หมายเลขคิว</span>
          {calledTimeText && (
            <>
              <span className="opacity-40">•</span>
              <span className="inline-flex items-center gap-1 font-bold tracking-normal text-teal-100 tabular-nums">
                <Clock3 size={12} aria-hidden="true" />
                {calledTimeText}
              </span>
            </>
          )}
        </div>

        <div
          key={`${queueNumber}-${flashCycle}`}
          className={`
            queue-number relative mx-auto mt-2.5 flex w-full max-w-full
            items-center justify-center overflow-hidden rounded-3xl px-4 py-2
            text-[clamp(4.2rem,19cqw,7.2rem)]
            font-black leading-none tracking-tight tabular-nums
            transition-all duration-300
            ${
              flashing
                ? "animate-pulse bg-amber-300/20 text-amber-200 ring-2 ring-amber-300 shadow-[inset_0_0_24px_rgba(251,191,36,0.3)]"
                : "text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.2)]"
            }
          `}
        >
          <span className="truncate">{queueNumber}</span>
        </div>

        {/* ป้ายกระพริบแจ้งเตือนเมื่อเรียกคิว */}
        <div className="mt-2.5 flex min-h-[28px] items-center justify-center">
          {flashing ? (
            <div className="inline-flex animate-bounce items-center gap-2 rounded-full bg-amber-300 px-4 py-1 text-xs font-black text-slate-950 shadow-md @sm:text-sm">
              <Sparkles size={15} className="text-amber-700" />
              <span>กำลังเรียกหมายเลข {queueNumber}</span>
            </div>
          ) : (
            <span className="text-xs font-semibold text-teal-100/75">
              {hasQueue
                ? "กรุณาติดต่อตามช่องบริการด้านล่าง"
                : "ยังไม่มีคิวที่กำลังเรียกในขณะนี้"}
            </span>
          )}
        </div>
      </div>

      {/* SERVICE DESK / ROOM BOX */}
      <div
        className={`
          relative mx-3 mb-3.5 rounded-2xl
          border px-4 py-3.5 text-center
          transition-all duration-300 @sm:mx-4
          ${
            flashing
              ? "border-amber-300 bg-gradient-to-b from-amber-50 to-amber-100 ring-2 ring-amber-300/80 shadow-[0_8px_24px_-6px_rgba(251,191,36,0.5)]"
              : "border-white/50 bg-gradient-to-b from-white to-[#e8fbf7] shadow-lg"
          }
        `}
      >
        <div className="flex items-center justify-center gap-1.5 text-xs font-extrabold text-slate-500">
          <DoorOpen
            size={16}
            strokeWidth={2.3}
            className={flashing ? "text-amber-700" : "text-[#087e91]"}
            aria-hidden="true"
          />
          <span>จุดบริการ / โต๊ะ</span>
        </div>

        <p
          title={hasQueue ? serviceDesk : "รอเรียกคิว"}
          className={`
            mt-1 max-w-full truncate
            text-[clamp(1.65rem,6.5cqw,2.5rem)]
            font-black leading-tight tracking-tight
            ${flashing ? "text-amber-950" : "text-[#055866]"}
          `}
        >
          {hasQueue ? serviceDesk : "รอเรียกคิว"}
        </p>
      </div>
    </article>
  );
}

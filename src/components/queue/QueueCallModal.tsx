"use client";

import React, { useEffect, useState, memo } from "react";
import { Volume2, BellRing, X, MapPin } from "lucide-react";
import { APP_INFO } from "@/lib/constant";
import type { QueueAnnouncementItem } from "@/hooks/useQueueAnnouncement";

export interface QueueCallModalProps {
  queue: QueueAnnouncementItem | null;
  isAnnouncing: boolean;
}

const QueueCallModal = memo(function QueueCallModal({
  queue,
  isAnnouncing,
}: QueueCallModalProps) {
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  const activeKey = queue
    ? `${queue.id ?? ""}-${queue.queueNumber}-${queue.announcedAt ?? ""}`
    : null;

  useEffect(() => {
    if (isAnnouncing) {
      setDismissedId(null);
    }
  }, [isAnnouncing, activeKey]);

  useEffect(() => {
    if (!isAnnouncing || !queue) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeKey) {
        setDismissedId(activeKey);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAnnouncing, queue, activeKey]);

  const isVisible = Boolean(isAnnouncing && queue) && dismissedId !== activeKey;

  if (!isVisible || !queue) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-live="assertive"
      aria-label={`กำลังเรียกคิวหมายเลข ${queue.queueNumber}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 sm:p-8"
    >
      {/* Keyframes แบบ GPU-Accelerated (ใช้เฉพาะ opacity และ transform เพื่อความลื่นบน Pi 4) */}
      <style>{`
        @keyframes queueNumberBlink {
          0%, 100% {
            opacity: 1;
            transform: scale(1) translateZ(0);
          }
          50% {
            opacity: 0.72;
            transform: scale(1.045) translateZ(0);
          }
        }
        @keyframes modalBorderPulse {
          0%, 100% {
            opacity: 0.95;
          }
          50% {
            opacity: 0.35;
          }
        }
        @keyframes eqBar {
          0%, 100% {
            transform: scaleY(0.35) translateZ(0);
          }
          50% {
            transform: scaleY(1) translateZ(0);
          }
        }
      `}</style>

      {/* กรอบการ์ดหลัก */}
      <div className="relative w-full max-w-4xl rounded-3xl bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 border-2 border-teal-400/70 shadow-2xl overflow-hidden">
        {/* เส้นขอบเรืองแสงกระพริบนุ่มนวลรอบการ์ด */}
        <div
          aria-hidden="true"
          style={{ animation: "modalBorderPulse 1.5s ease-in-out infinite" }}
          className="pointer-events-none absolute inset-0 rounded-3xl border-2 border-amber-300/80"
        />

        {/* แถบสีด้านบนสุดกระพริบสลับจังหวะ */}
        <div
          style={{ animation: "modalBorderPulse 1.2s ease-in-out infinite" }}
          className="h-2.5 w-full bg-gradient-to-r from-teal-400 via-amber-300 to-emerald-400"
        />

        {/* ปุ่มปิดมุมขวาบน */}
        <button
          type="button"
          onClick={() => activeKey && setDismissedId(activeKey)}
          aria-label="ปิดหน้าต่างแจ้งเตือนคิว"
          className="absolute top-5 right-5 z-10 p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-6 py-7 sm:px-12 sm:py-9 flex flex-col items-center text-center">
          {/* ป้ายสถานะกำลังเรียกคิว + จุดไฟ Ping + แท่งคลื่นเสียง */}
          <div className="inline-flex items-center gap-3 px-5 py-2 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-base sm:text-lg font-bold tracking-wide leading-normal">
            <span className="relative flex h-3 w-3 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-300 opacity-80" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-300" />
            </span>

            <BellRing className="w-5 h-5 text-amber-300 animate-bounce shrink-0" />
            <span>ขอเชิญหมายเลขคิว</span>

            {/* แท่งคลื่นเสียง 3 ขีด */}
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-0.5 h-4 px-1"
            >
              <span
                style={{ animation: "eqBar 0.7s ease-in-out infinite" }}
                className="w-1 h-4 rounded-full bg-amber-300 origin-bottom"
              />
              <span
                style={{ animation: "eqBar 0.7s ease-in-out 0.2s infinite" }}
                className="w-1 h-4 rounded-full bg-amber-300 origin-bottom"
              />
              <span
                style={{ animation: "eqBar 0.7s ease-in-out 0.4s infinite" }}
                className="w-1 h-4 rounded-full bg-amber-300 origin-bottom"
              />
            </span>
          </div>

          {/* หมายเลขคิวขนาดใหญ่พิเศษพร้อมแอนิเมชันกระพริบ */}
          <div className="my-5 sm:my-7">
            <div
              style={{
                animation: "queueNumberBlink 1.35s ease-in-out infinite",
                willChange: "transform, opacity",
              }}
              className="text-[clamp(6rem,14vw,11rem)] font-black leading-none tracking-tight tabular-nums text-white drop-shadow-md"
            >
              {queue.queueNumber}
            </div>

            {queue.patientName && (
              <p className="mt-3 text-xl sm:text-2xl font-semibold text-teal-100 leading-relaxed max-w-3xl break-words">
                คุณ {queue.patientName}
              </p>
            )}
          </div>

          {/* กล่องปลายทาง: แยกป้ายด้านบน + ชื่อห้องตรวจเต็มความกว้าง */}
          <div className="relative w-full max-w-3xl rounded-2xl bg-gradient-to-b from-emerald-700/90 to-teal-800/95 border-2 border-emerald-300/60 px-6 py-5 sm:px-10 sm:py-6 shadow-xl flex flex-col items-center justify-center gap-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-black/30 border border-white/15 text-teal-100 text-sm sm:text-base font-semibold leading-normal">
              <MapPin className="w-4 h-4 text-amber-300 shrink-0" />
              <span>เชิญที่จุดบริการ</span>
            </div>

            <div
              style={{
                animation: "modalBorderPulse 1.6s ease-in-out infinite",
              }}
              className="w-full py-1 text-[clamp(2rem,4.5vw,3.5rem)] font-extrabold text-amber-200 leading-[1.35] tracking-normal break-words drop-shadow-sm"
            >
              {queue.servicePointName}
            </div>
          </div>

          {/* ข้อความด้านล่าง */}
          <p className="mt-5 text-xs sm:text-sm text-slate-300/80 leading-relaxed">
            {APP_INFO?.organization ?? "โรงพยาบาลยางตลาด"} •
            กรุณาติดต่อเจ้าหน้าที่ตามช่องบริการที่ระบุ
          </p>
        </div>
      </div>
    </div>
  );
});

export default QueueCallModal;

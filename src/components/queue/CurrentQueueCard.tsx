"use client";

import React, { memo } from "react";
import { Volume2, ArrowRight } from "lucide-react";

interface CurrentQueueProps {
  queue?: {
    queueNumber: string;
    servicePointName: string;
    patientName?: string;
  } | null;
  isAnnouncing: boolean;
}

const CurrentQueueCard = memo(function CurrentQueueCard({
  queue,
  isAnnouncing,
}: CurrentQueueProps) {
  return (
    <div
      className={`h-full rounded-2xl p-6 flex flex-col justify-between border transition-colors duration-200 ${
        isAnnouncing
          ? "bg-gradient-to-br from-teal-600 to-emerald-700 border-teal-300 shadow-lg shadow-teal-950/60"
          : "bg-slate-900/90 border-white/10"
      }`}
    >
      {/* ส่วนหัวการ์ด */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-semibold tracking-wide bg-white/10 text-teal-200 leading-normal">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              isAnnouncing ? "bg-amber-300 animate-ping" : "bg-emerald-400"
            }`}
          />
          {isAnnouncing ? "กำลังเรียกคิว..." : "หมายเลขคิวปัจจุบัน"}
        </span>

        {isAnnouncing && (
          <Volume2 className="w-7 h-7 text-amber-300 animate-pulse" />
        )}
      </div>

      {/* ตัวเลขคิวขนาดใหญ่ */}
      <div className="my-auto text-center">
        <div className="text-[clamp(4.5rem,7.5vw,7.5rem)] font-black leading-none tracking-tight tabular-nums text-white drop-shadow-sm">
          {queue?.queueNumber || "---"}
        </div>
        {queue?.patientName && (
          <p className="mt-2 text-xl font-medium text-teal-100/90 leading-relaxed truncate">
            {queue.patientName}
          </p>
        )}
      </div>

      {/* ช่องบริการ / ห้องตรวจ */}
      <div className="rounded-xl bg-black/35 border border-white/10 px-5 py-3 flex items-center justify-between gap-3">
        <span className="text-base font-medium text-slate-300 shrink-0 leading-normal">
          เชิญที่ช่องบริการ
        </span>
        <div className="flex items-center gap-2 min-w-0">
          <ArrowRight className="w-5 h-5 text-teal-300 shrink-0" />
          <span className="py-0.5 text-2xl lg:text-3xl font-bold text-amber-200 leading-[1.35] truncate">
            {queue?.servicePointName || "รอเรียกคิว"}
          </span>
        </div>
      </div>
    </div>
  );
});

export default CurrentQueueCard;

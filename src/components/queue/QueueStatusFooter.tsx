"use client";

import React, { memo } from "react";
import { Wifi, WifiOff, Megaphone, Building2, Code2 } from "lucide-react";
import { APP_INFO } from "@/lib/constant";
import type { ConnectionStatus } from "@/hooks/useQueueAnnouncement";

export interface QueueStatusFooterProps {
  status: ConnectionStatus;
  announcementText?: string;
}

const QueueStatusFooter = memo(function QueueStatusFooter({
  status,
  announcementText,
}: QueueStatusFooterProps) {
  const isConnected = status === "connected";

  const organization = APP_INFO?.organization ?? "โรงพยาบาลยางตลาด";
  const author = APP_INFO?.author ?? "Ton Thanatnin";
  const version = APP_INFO?.version ?? "1.2";

  return (
    <footer
      aria-label="แถบสถานะระบบและข้อมูลผู้พัฒนา"
      className="h-11 shrink-0 px-5 bg-gradient-to-r from-slate-950 via-slate-900/95 to-slate-950 border-t border-white/10 flex items-center justify-between gap-4 text-xs select-none"
    >
      {/* โซนซ้าย: ป้ายสถานะการเชื่อมต่อ Real-time */}
      <div className="flex items-center gap-2 shrink-0">
        {isConnected ? (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 font-medium shadow-inner">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            <span>เชื่อมต่อระบบคิวปกติ</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-200 font-medium animate-pulse">
            <WifiOff className="w-3.5 h-3.5 text-amber-400" />
            <span>กำลังเชื่อมต่อใหม่...</span>
          </div>
        )}
      </div>

      {/* โซนกลาง: แถบข้อความประชาสัมพันธ์ (แสดงอัตโนมัติเมื่อมีประกาศ) */}
      {announcementText ? (
        <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-teal-500/10 border border-teal-400/20 text-teal-100 truncate min-w-0 max-w-2xl">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-400/20 text-teal-200 text-[10px] font-bold uppercase tracking-wider shrink-0">
            <Megaphone className="w-3 h-3" />
            ประกาศ
          </span>
          <span className="truncate font-medium">{announcementText}</span>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* โซนขวา: ป้ายเครดิตหน่วยงาน + ผู้พัฒนา + เวอร์ชัน */}
      <div className="flex items-center shrink-0">
        <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-slate-300">
          {/* ชื่อโรงพยาบาล */}
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal-200">
            <Building2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span>{organization}</span>
          </span>

          <span className="h-3.5 w-px bg-white/15" aria-hidden="true" />

          {/* ผู้พัฒนา */}
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <Code2 className="w-3.5 h-3.5 text-sky-400 shrink-0 hidden sm:inline" />
            <span>
              By <strong className="font-semibold text-white">{author}</strong>
            </span>
          </span>

          {/* ป้ายเวอร์ชัน */}
          <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-teal-500/25 to-emerald-500/25 border border-teal-400/35 text-[11px] font-mono font-bold text-teal-200 tabular-nums">
            version {version}
          </span>
        </div>
      </div>
    </footer>
  );
});

export default QueueStatusFooter;

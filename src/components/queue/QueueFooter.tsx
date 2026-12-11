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

  return (
    <footer className="h-10 shrink-0 px-5 bg-slate-950/95 border-t border-white/10 flex items-center justify-between gap-4 text-xs">
      {/* ซ้าย: สถานะการเชื่อมต่อระบบคิว */}
      <div className="flex items-center gap-2 shrink-0">
        {isConnected ? (
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/25 text-emerald-300 font-medium">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Wifi className="w-3.5 h-3.5" />
            <span>เชื่อมต่อระบบคิวปกติ</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 font-medium animate-pulse">
            <WifiOff className="w-3.5 h-3.5" />
            <span>กำลังเชื่อมต่อใหม่...</span>
          </span>
        )}
      </div>

      {/* กลาง: แถบข้อความประกาศจาก Server (แสดงเมื่อมีข้อความ) */}
      {announcementText ? (
        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 border border-teal-400/20 text-teal-200 truncate min-w-0 max-w-xl">
          <Megaphone className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="truncate">{announcementText}</span>
        </div>
      ) : (
        <div className="flex-1" />
      )}

      {/* ขวา: เครดิตโรงพยาบาลยางตลาด + ผู้พัฒนา + เวอร์ชัน */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-slate-300">
          <Building2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          <span className="font-semibold text-slate-100">
            {APP_INFO.organization}
          </span>
          <span className="text-white/20">|</span>
          <Code2 className="w-3.5 h-3.5 text-sky-400 shrink-0 hidden sm:inline" />
          <span className="text-slate-300">
            By{" "}
            <strong className="font-semibold text-white">
              {APP_INFO.author}
            </strong>
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-teal-500/20 border border-teal-400/30 text-[11px] font-mono font-semibold text-teal-200 tabular-nums">
            version {APP_INFO.version}
          </span>
        </div>
      </div>
    </footer>
  );
});

export default QueueStatusFooter;

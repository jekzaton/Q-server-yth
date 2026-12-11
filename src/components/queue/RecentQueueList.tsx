"use client";

import React, { memo } from "react";
import { Clock, ArrowRight } from "lucide-react";
import type { QueueAnnouncementItem } from "@/hooks/useQueueAnnouncement";

export interface RecentQueueListProps {
  queues: QueueAnnouncementItem[];
}

const RecentQueueList = memo(function RecentQueueList({
  queues,
}: RecentQueueListProps) {
  return (
    <div className="h-full rounded-2xl p-5 bg-slate-900/90 border border-white/10 flex flex-col min-h-0">
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div className="flex items-center gap-2 text-slate-300">
          <Clock className="w-4 h-4 text-teal-400" />
          <h2 className="text-base font-semibold tracking-wide">
            คิวที่เรียกไปล่าสุด
          </h2>
        </div>
        <span className="text-xs text-slate-400">{queues.length} รายการ</span>
      </div>

      {queues.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
          ยังไม่มีประวัติการเรียกคิว
        </div>
      ) : (
        <ul className="flex-1 min-h-0 grid grid-rows-4 gap-2.5">
          {queues.slice(0, 4).map((item, idx) => (
            <li
              key={`${item.queueNumber}-${idx}`}
              className="rounded-xl px-4 bg-white/[0.04] border border-white/5 flex items-center justify-between gap-3 min-h-0"
            >
              <span className="text-2xl font-extrabold text-white tabular-nums tracking-tight">
                {item.queueNumber}
              </span>
              <div className="flex items-center gap-2 min-w-0">
                <ArrowRight className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="text-base font-semibold text-teal-200 truncate">
                  {item.servicePointName}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

export default RecentQueueList;

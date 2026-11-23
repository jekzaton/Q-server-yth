"use client";

import { CircleAlert } from "lucide-react";

import CurrentQueueCard from "./CurrentQueueCard";
import RecentQueueList from "./RecentQueueList";

import type { QueuePanelProps } from "@/types/queueType";

export default function QueuePanel({
  current,
  others,
  queue,
  error,

  queueTime,
}: QueuePanelProps) {
  return (
    <section
      aria-label="ระบบแสดงคิวรับบริการ"
      className="flex min-h-[580px] min-w-0 flex-col gap-4 xl:min-h-0"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800"
        >
          <CircleAlert size={20} className="mt-0.5 shrink-0" />
          <span>{error} — ระบบจะลองเชื่อมต่อใหม่อัตโนมัติทุก 6 วินาที</span>
        </div>
      )}

      <CurrentQueueCard current={current ?? null} />

      <RecentQueueList
        others={others}
        loading={!queue && !error}
        queueTime={queueTime}
      />
    </section>
  );
}

import { Clock3, History, Ticket } from "lucide-react";

import type { QueueItem } from "@/types/queueType";

interface RecentQueueListProps {
  others: QueueItem[];
  loading: boolean;
  queueTime: (value: string) => string;
}

export default function RecentQueueList({
  others,
  loading,
  queueTime,
}: RecentQueueListProps) {
  return (
    <section className="flex min-h-[240px] flex-1 flex-col overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_8px_28px_-18px_rgba(10,50,90,.3)]">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <History size={22} />
          </span>

          <div>
            <h3 className="text-base font-extrabold text-[#123653] sm:text-lg">
              คิวที่เรียกก่อนหน้า
            </h3>
            <p className="text-[11px] font-bold tracking-wider text-slate-400">
              RECENT QUEUES
            </p>
          </div>
        </div>

        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
          {others.length} รายการ
        </span>
      </header>

      <div className="grid grid-cols-[1fr_1.2fr_.7fr] gap-3 bg-slate-50 px-4 py-3 text-xs font-extrabold text-slate-500 sm:px-6">
        <span>หมายเลขคิว</span>
        <span>ห้องตรวจ / จุดบริการ</span>
        <span className="text-right">เวลา</span>
      </div>

      <div className="flex-1">
        {others.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {others.map((item, index) => (
              <div
                key={`${item.queueNumber}-${item.calledAt}-${index}`}
                className="grid min-h-[66px] grid-cols-[1fr_1.2fr_.7fr] items-center gap-3 px-4 py-3 transition-colors even:bg-[#f7faff] hover:bg-sky-50 sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-sky-500" />
                  <strong className="queue-number truncate text-xl font-black tracking-tight text-[#124a7a] sm:text-2xl">
                    {item.queueNumber}
                  </strong>
                </div>

                <span
                  title={item.roomName}
                  className="truncate text-sm font-extrabold text-slate-700 sm:text-base"
                >
                  {item.roomName}
                </span>

                <span className="flex items-center justify-end gap-1.5 text-sm font-bold tabular-nums text-slate-500 sm:text-base">
                  <Clock3
                    size={14}
                    className="hidden shrink-0 text-slate-400 sm:block"
                  />
                  {queueTime(item.calledAt)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex min-h-[180px] flex-col items-center justify-center gap-3 px-5 py-8 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <Ticket size={30} strokeWidth={1.5} />
            </div>

            <div>
              <p className="font-extrabold text-slate-600">
                {loading
                  ? "กำลังโหลดข้อมูลคิว..."
                  : "ยังไม่มีประวัติคิวที่เรียก"}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                ข้อมูลคิวจะแสดงเมื่อมีการเรียกให้เข้ารับบริการ
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

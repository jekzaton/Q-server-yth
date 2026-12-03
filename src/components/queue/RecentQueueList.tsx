import { Clock3, History, MapPin, Ticket } from "lucide-react";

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
    <section
      aria-label="รายการคิวที่เรียกก่อนหน้า"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] border border-white/90 bg-white/95 shadow-[0_14px_32px_-16px_rgba(6,75,119,0.22)] ring-1 ring-inset ring-slate-200/75 backdrop-blur-md"
    >
      {/* Header */}
      <header className="relative flex shrink-0 items-center justify-between gap-2.5 border-b border-slate-100 bg-gradient-to-r from-[#f2f8fd] via-white to-[#edfbf8] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#064b77] via-[#07718b] to-[#009c91] text-white shadow-[0_4px_12px_-3px_rgba(7,113,139,0.45)] ring-1 ring-inset ring-white/25">
            <History size={18} strokeWidth={2.3} aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <h3 className="truncate text-sm font-black leading-tight text-[#0f3554] sm:text-[15px]">
              คิวที่เรียกก่อนหน้า
            </h3>
            <p className="text-[9px] font-bold tracking-[0.12em] text-slate-400">
              RECENT QUEUES
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-teal-200/80 bg-gradient-to-r from-sky-50 to-teal-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#065f73]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#009c91] shadow-[0_0_6px_#009c91]" />
          {others.length} รายการ
        </span>
      </header>

      {/* Column Headers */}
      <div className="grid shrink-0 grid-cols-[88px_minmax(0,1fr)_70px] items-center gap-1.5 border-b border-slate-100 bg-slate-50/90 px-3.5 py-1.5 text-[11px] font-extrabold tracking-wide text-slate-500 sm:grid-cols-[100px_minmax(0,1fr)_78px] sm:px-4">
        <span className="text-center">หมายเลขคิว</span>
        <span className="text-center">ห้องตรวจ / จุดบริการ</span>
        <span className="text-right">เวลาเรียก</span>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {loading && others.length === 0 ? (
          <div className="space-y-1.5">
            {[0, 1, 2, 3, 4].map((skeleton) => (
              <div
                key={skeleton}
                className="grid min-h-[46px] animate-pulse grid-cols-[88px_minmax(0,1fr)_70px] items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/70 px-2 py-1 sm:grid-cols-[100px_minmax(0,1fr)_78px]"
              >
                <div className="h-8 rounded-lg bg-slate-200/70" />
                <div className="mx-auto h-4 w-2/3 rounded-md bg-slate-200/70" />
                <div className="ml-auto h-4 w-12 rounded-md bg-slate-200/70" />
              </div>
            ))}
          </div>
        ) : others.length > 0 ? (
          <div className="space-y-1.5">
            {others.map((item, index) => {
              const isLatestPrevious = index === 0;

              return (
                <div
                  key={`${item.queueNumber}-${item.calledAt}-${index}`}
                  className={`relative grid min-h-[46px] grid-cols-[88px_minmax(0,1fr)_70px] items-center gap-1.5 overflow-hidden rounded-xl border px-2 py-1 transition-all duration-200 sm:grid-cols-[100px_minmax(0,1fr)_78px] ${
                    isLatestPrevious
                      ? "border-teal-200/90 bg-gradient-to-r from-[#eef8ff] via-[#f3fbfa] to-[#ebf9f6] shadow-[0_4px_12px_-6px_rgba(7,113,139,0.28)]"
                      : "border-slate-200/70 bg-slate-50/40 hover:border-sky-200 hover:bg-sky-50/40"
                  }`}
                >
                  {/* แถบสีเน้นรายการก่อนหน้าล่าสุด */}
                  {isLatestPrevious && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-1 rounded-r-full bg-gradient-to-b from-[#064b77] to-[#009c91]"
                    />
                  )}

                  {/* ช่องหมายเลขคิว */}
                  <div
                    className={`flex h-8 w-full items-center justify-center rounded-lg px-2 ring-1 ring-inset sm:h-9 ${
                      isLatestPrevious
                        ? "bg-gradient-to-br from-[#053f66] via-[#076c87] to-[#00968c] text-white shadow-[0_3px_10px_-3px_rgba(6,75,119,0.45)] ring-white/25"
                        : "bg-gradient-to-b from-[#eff7ff] to-[#e1effb] text-[#084c7a] ring-sky-200/85"
                    }`}
                  >
                    <strong className="queue-number truncate text-base font-black tracking-tight tabular-nums sm:text-lg">
                      {item.queueNumber}
                    </strong>
                  </div>

                  {/* ห้องตรวจ / จุดบริการ (จัดกึ่งกลางชิดกระชับ) */}
                  <div className="flex min-w-0 items-center justify-center gap-1.5 px-1">
                    <span
                      className={`hidden h-5 w-5 shrink-0 items-center justify-center rounded-md sm:flex ${
                        isLatestPrevious
                          ? "bg-teal-100/90 text-[#07718b]"
                          : "bg-slate-200/60 text-slate-400"
                      }`}
                    >
                      <MapPin size={12} strokeWidth={2.4} aria-hidden="true" />
                    </span>
                    <span
                      title={item.roomName}
                      className={`truncate text-center text-[13px] font-extrabold sm:text-sm ${
                        isLatestPrevious ? "text-[#0f3554]" : "text-slate-700"
                      }`}
                    >
                      {item.roomName}
                    </span>
                  </div>

                  {/* เวลาเรียก */}
                  <div className="flex items-center justify-end">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-extrabold tabular-nums sm:text-xs ${
                        isLatestPrevious
                          ? "bg-white text-[#07718b] shadow-2xs ring-1 ring-inset ring-teal-200/90"
                          : "text-slate-500"
                      }`}
                    >
                      <Clock3
                        size={11}
                        strokeWidth={2.3}
                        aria-hidden="true"
                        className="hidden shrink-0 opacity-75 sm:block"
                      />
                      {queueTime(item.calledAt)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-full min-h-[140px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-5 text-center">
            <div className="rounded-xl bg-gradient-to-br from-sky-50 to-teal-50 p-3 text-[#07718b] ring-1 ring-inset ring-sky-200/70">
              <Ticket size={22} strokeWidth={1.8} aria-hidden="true" />
            </div>

            <div>
              <p className="text-xs font-extrabold text-slate-700 sm:text-sm">
                ยังไม่มีประวัติคิวที่เรียก
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                รายการคิวก่อนหน้าจะแสดงอัตโนมัติเมื่อมีการเรียกคิวถัดไป
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

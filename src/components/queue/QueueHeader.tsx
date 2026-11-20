"use client";

import { Activity, RefreshCw, Ticket } from "lucide-react";

interface QueueHeaderProps {
  servicePointId: string | number;
  refreshing: boolean;
  error: string | null;
  onRefresh: () => void | Promise<void>;
}

export default function QueueHeader({
  servicePointId,
  refreshing,
  error,
  onRefresh,
}: QueueHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-500/15">
          <Ticket size={25} strokeWidth={2.2} />
        </div>

        <div>
          <h2 className="text-lg font-black tracking-tight text-[#123653] sm:text-xl">
            คิวรับบริการ
          </h2>

          <div className="mt-0.5 flex items-center gap-2">
            <Activity size={13} className="text-sky-600" />
            <span className="text-[11px] font-bold tracking-widest text-slate-400">
              LIVE QUEUE STATUS
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${
            error
              ? "bg-amber-50 text-amber-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              error ? "bg-amber-500" : "bg-emerald-500"
            }`}
          />
          {error ? "การเชื่อมต่อขัดข้อง" : "เชื่อมต่อปกติ"}
        </span>

        <span className="hidden rounded-xl bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-600 sm:inline-flex">
          จุดบริการ {servicePointId}
        </span>

        <button
          type="button"
          title="รีเฟรชข้อมูลคิว"
          aria-label="รีเฟรชข้อมูลคิว"
          disabled={refreshing}
          onClick={() => void onRefresh()}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-700 transition hover:border-blue-300 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
        >
          <RefreshCw size={19} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>
    </header>
  );
}

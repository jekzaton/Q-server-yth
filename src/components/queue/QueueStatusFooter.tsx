import { QueuePanelProps } from "@/types/queueType";
import { CircleAlert, RefreshCw, Wifi, WifiOff } from "lucide-react";

type QueueStatusFooterProps = Pick<
  QueuePanelProps,
  "error" | "refreshing" | "lastSuccess" | "bangkokTime"
> & {
  demo: boolean;
};

export default function QueueStatusFooter({
  error,
  refreshing,
  lastSuccess,
  demo,
  bangkokTime,
}: QueueStatusFooterProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500 shadow-sm sm:px-5">
        <div className="flex items-center gap-2">
          {error ? (
            <WifiOff size={18} className="text-amber-600" />
          ) : refreshing ? (
            <RefreshCw size={18} className="animate-spin text-blue-600" />
          ) : (
            <Wifi size={18} className="text-emerald-600" />
          )}

          <span>
            {error
              ? "ข้อมูลอาจไม่เป็นปัจจุบัน"
              : refreshing
                ? "กำลังอัปเดตข้อมูล..."
                : "อัปเดตอัตโนมัติทุก 6 วินาที"}
          </span>
        </div>

        <span className="font-bold tabular-nums text-slate-600">
          {lastSuccess
            ? `อัปเดตล่าสุด ${bangkokTime(lastSuccess, true)}`
            : "กำลังเชื่อมต่อ"}
        </span>
      </div>

      {demo && (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-xs font-extrabold text-amber-800">
          <CircleAlert size={17} className="shrink-0" />
          ข้อมูลสาธิตเท่านั้น — ยังไม่ได้เชื่อมต่อฐานข้อมูลจริง
        </div>
      )}
    </div>
  );
}

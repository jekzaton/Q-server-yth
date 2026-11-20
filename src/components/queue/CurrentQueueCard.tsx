import { DoorOpen, Megaphone } from "lucide-react";
import type { QueueItem } from "@/types/queueType";

interface CurrentQueueCardProps {
  current: QueueItem | null;

  // เก็บไว้เพื่อรองรับการเรียกใช้ Component เดิม
  servicePointName?: string | null;
  queueTime?: (value: string) => string;
}

export default function CurrentQueueCard({ current }: CurrentQueueCardProps) {
  const hasQueue = Boolean(current);

  const queueNumber = current?.queueNumber?.trim() || "—";

  // ใช้ roomName ที่ได้จาก q4u_service_rooms
  // เช่น "โต๊ะ 24"
  const serviceDesk = current?.roomName?.trim() || "รอระบุจุดบริการ";

  return (
    <article
      aria-label="คิวที่เรียกล่าสุด"
      className="
        @container relative isolate w-full min-w-0
        overflow-hidden rounded-[24px]
        bg-gradient-to-br
        from-[#064b77] via-[#07718b] to-[#009c91]
        text-white
        shadow-[0_14px_32px_-15px_rgba(0,83,108,.45)]
      "
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -right-20 -top-24
          h-56 w-56 rounded-full
          border-[36px] border-white/[0.05]
        "
      />

      {/* HEADER */}
      <div className="relative flex items-center justify-between gap-2 border-b border-white/15 px-4 py-3 @sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <Megaphone size={20} />
          </span>

          <div className="min-w-0">
            <h3 className="text-sm font-black leading-tight @sm:text-base">
              คิวที่เรียกล่าสุด
            </h3>

            <p className="mt-0.5 text-[9px] font-semibold tracking-wider text-teal-100/80">
              CURRENTLY SERVING
            </p>
          </div>
        </div>

        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1.5 text-[10px] font-bold">
          <span
            className={`h-2 w-2 rounded-full ${
              hasQueue ? "bg-emerald-300" : "bg-slate-300"
            }`}
          />
          {hasQueue ? "NOW SERVING" : "WAITING"}
        </span>
      </div>

      {/* QUEUE NUMBER */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="relative px-4 pb-3 pt-4 text-center"
      >
        <p className="text-[11px] font-bold tracking-[.15em] text-teal-100">
          หมายเลขคิว
        </p>

        <div
          key={`${queueNumber}-${current?.calledAt ?? ""}`}
          className="
            queue-number mt-1 max-w-full
            break-words
            text-[clamp(4rem,18cqw,7rem)]
            font-black leading-none
            tracking-tight tabular-nums
            drop-shadow-[0_4px_12px_rgba(0,0,0,.14)]
          "
        >
          {queueNumber}
        </div>
      </div>

      {/* SERVICE DESK */}
      <div className="relative mx-3 mb-3 rounded-2xl border border-white/30 bg-[#eafff9] px-4 py-3 text-center shadow-lg @sm:mx-4">
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600">
          <DoorOpen size={17} className="text-teal-700" />
          จุดบริการ / โต๊ะ
        </div>

        <p
          title={hasQueue ? serviceDesk : "รอเรียกคิว"}
          className="
            mt-1.5 max-w-full break-words
            text-[clamp(1.7rem,6.5cqw,2.6rem)]
            font-black leading-tight
            tracking-tight text-[#066b75]
          "
        >
          {hasQueue ? serviceDesk : "รอเรียกคิว"}
        </p>
      </div>
    </article>
  );
}

"use client";

import {
  CalendarDays,
  Clock3,
  Heart,
  Megaphone,
  ShieldCheck,
} from "lucide-react";

interface QueueFooterProps {
  now: Date | null;
  bangkokDate: (date: Date) => string;
  bangkokTime: (date: Date, withSeconds?: boolean) => string;
  message?: string;
}

export default function QueueFooter({
  now,
  bangkokDate,
  bangkokTime,
  message = "บริการดี เชื่อถือได้ ภาคภูมิใจในองค์กร ยินดีต้อนรับสู่โรงพยาบาลยางตลาด",
}: QueueFooterProps) {
  return (
    <footer className="relative isolate w-full overflow-hidden bg-gradient-to-r from-[#043456] via-[#075d85] to-[#008d86] text-white shadow-[0_-8px_28px_rgba(4,52,86,0.2)]">
      {/* แถบสีเรืองแสงด้านบนให้รับกับ Navbar */}
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-sky-300 via-teal-200 to-emerald-300"
      />

      <div className="flex min-h-[68px] flex-wrap items-center gap-3 px-3 py-2 sm:px-5 lg:flex-nowrap lg:px-6">
        {/* โลโก้และชื่อโรงพยาบาลด้านซ้าย */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-b from-white to-sky-50 text-[#065683] shadow-sm ring-1 ring-inset ring-white">
            <Heart size={20} fill="currentColor" aria-hidden="true" />
          </div>

          <div className="hidden xl:block">
            <p className="text-sm font-black leading-tight tracking-tight text-white">
              โรงพยาบาลยางตลาด
            </p>
            <p className="mt-0.5 text-[9px] font-bold tracking-[0.14em] text-teal-100/80">
              YANGTALAD HOSPITAL
            </p>
          </div>
        </div>

        {/* แถบข้อความวิ่งประชาสัมพันธ์ */}
        <div className="relative flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden rounded-2xl border border-white/15 bg-[#042d4c]/45 px-3 py-2 lg:mx-2">
          <span className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-teal-400/20 px-2.5 py-1 text-[11px] font-extrabold text-teal-100 ring-1 ring-inset ring-white/15 sm:inline-flex">
            <Megaphone size={13} aria-hidden="true" />
            <span>ประชาสัมพันธ์</span>
          </span>

          <div className="ticker-mask min-w-0 flex-1 overflow-hidden">
            <div className="ticker-track flex w-max items-center gap-10 whitespace-nowrap">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  aria-hidden={item === 1}
                  className="flex shrink-0 items-center gap-3.5 text-sm font-bold sm:text-[15px]"
                >
                  <ShieldCheck
                    size={17}
                    className="shrink-0 text-teal-200"
                    aria-hidden="true"
                  />
                  <span className="text-white">{message}</span>
                  <span className="text-teal-300" aria-hidden="true">
                    ✦
                  </span>
                  <span className="text-teal-100">
                    ขอบคุณที่ไว้วางใจใช้บริการของเรา
                  </span>
                  <span className="text-teal-300" aria-hidden="true">
                    ✦
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* สถานะ LIVE, วันที่ และเวลา */}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-3 py-1.5 text-[11px] font-extrabold text-emerald-50 sm:flex">
            <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_8px_#6ee7b7]" />
            <span>LIVE</span>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#042d4c]/45 px-3 py-2">
            <CalendarDays
              size={16}
              className="shrink-0 text-teal-200"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap text-xs font-extrabold text-white sm:text-sm">
              {now ? bangkokDate(now) : "—"}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-gradient-to-b from-white to-sky-50 px-3.5 py-2 text-[#053f66] shadow-sm ring-1 ring-inset ring-white">
            <Clock3
              size={17}
              strokeWidth={2.4}
              className="shrink-0 text-[#07718b]"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap text-sm font-black tabular-nums sm:text-base">
              {now ? `${bangkokTime(now, false)} น.` : "--:--"}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

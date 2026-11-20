"use client";

import { CalendarDays, Clock3, Heart, Radio, ShieldCheck } from "lucide-react";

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
    <footer className="relative isolate flex min-h-[76px] w-full flex-wrap items-center gap-3 overflow-hidden border-t border-white/10 bg-gradient-to-r from-[#073d68] via-[#07577e] to-[#087f82] px-4 py-3 text-white shadow-[0_-8px_30px_rgba(4,46,75,.12)] sm:px-7 lg:flex-nowrap lg:px-9">
      {/* Decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-24 -z-10 h-48 w-48 rounded-full bg-teal-300/10 blur-3xl"
      />

      {/* Left Logo */}
      <div className="flex shrink-0 items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-white/15 shadow-inner backdrop-blur-sm">
          <Heart size={23} fill="currentColor" className="text-white" />
        </div>

        <div className="hidden xl:block">
          <p className="text-sm font-extrabold tracking-tight">
            โรงพยาบาลยางตลาด
          </p>
          <p className="text-[10px] font-semibold tracking-[.15em] text-teal-100/75">
            YANG TALAT HOSPITAL
          </p>
        </div>
      </div>

      {/* Running News */}
      <div className="relative min-w-0 flex-1 overflow-hidden lg:mx-3">
        <div className="ticker-mask overflow-hidden">
          <div className="ticker-track flex w-max items-center gap-12 whitespace-nowrap">
            {[0, 1].map((item) => (
              <div
                key={item}
                aria-hidden={item === 1}
                className="flex shrink-0 items-center gap-4 text-sm font-semibold sm:text-base"
              >
                <ShieldCheck size={19} className="shrink-0 text-teal-200" />
                <span>{message}</span>
                <span className="text-teal-300">✦</span>
                <span className="text-teal-100">
                  ขอบคุณที่ไว้วางใจใช้บริการของเรา
                </span>
                <span className="text-teal-300">✦</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Date & Time */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-400/10 px-3 py-2 text-xs font-bold text-emerald-100 sm:flex">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
          </span>
          LIVE
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2.5">
          <CalendarDays size={18} className="shrink-0 text-teal-100" />
          <span className="whitespace-nowrap text-xs font-bold sm:text-sm">
            {now ? bangkokDate(now) : "—"}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/15 px-3 py-2.5 shadow-inner">
          <Clock3 size={19} className="shrink-0 text-teal-100" />
          <span className="whitespace-nowrap text-sm font-black tabular-nums sm:text-base">
            {now ? bangkokTime(now, true) : "--:--:--"}
          </span>
        </div>
      </div>
    </footer>
  );
}

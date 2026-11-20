"use client";

import {
  Activity,
  Hospital,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings2,
  Stethoscope,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";

interface QueueNavbarProps {
  activePointName: string;
  healthy: boolean;
  soundOn: boolean;
  audioReady: boolean;
  fullscreen: boolean;
  refreshing: boolean;

  onRefresh: () => void | Promise<void>;
  onToggleSound: () => void;
  onOpenSettings: () => void;
  onToggleFullscreen: () => void | Promise<void>;
  onTestAnnouncement?: () => void;
}

export default function QueueNavbar({
  activePointName,
  healthy,
  soundOn,
  audioReady,
  fullscreen,
  refreshing,
  onRefresh,
  onToggleSound,
  onOpenSettings,
  onToggleFullscreen,
  onTestAnnouncement,
}: QueueNavbarProps) {
  const actionClass =
    "flex h-10 w-10 shrink-0 items-center justify-center " +
    "rounded-xl border border-white/15 bg-white/10 text-white " +
    "transition-all duration-200 hover:border-white/30 " +
    "hover:bg-white/20 active:scale-95 " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 " +
    "focus-visible:outline-teal-200 " +
    "disabled:cursor-not-allowed disabled:opacity-50 " +
    "sm:h-11 sm:w-11";

  return (
    <header
      className="
        relative isolate z-20 w-full min-w-0
        bg-gradient-to-r
        from-[#06395f] via-[#08618c] to-[#078b91]
        text-white
        shadow-[0_8px_30px_rgba(0,60,100,.18)]
      "
    >
      {/* Background decorations */}
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute -right-24 -top-28
          -z-10 h-64 w-64 rounded-full
          border-[45px] border-white/[0.04]
        "
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute left-1/3 top-0
          -z-10 h-32 w-64 rounded-full
          bg-sky-300/10 blur-3xl
        "
      />

      {/* MAIN NAVBAR */}
      <div
        className="
          flex min-h-[76px] min-w-0 flex-wrap
          items-center justify-between gap-x-4 gap-y-3
          px-3 py-3
          sm:px-5
          lg:min-h-[84px] lg:px-7
          2xl:px-9
        "
      >
        {/* LEFT: Hospital + Service Point */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {/* Hospital Icon */}
          <div
            className="
              flex h-11 w-11 shrink-0 items-center
              justify-center rounded-2xl
              border border-white/20 bg-white
              text-[#076b93] shadow-lg shadow-black/10
              sm:h-12 sm:w-12
            "
          >
            <Hospital size={28} strokeWidth={1.8} />
          </div>

          {/* Hospital Name */}
          <div className="min-w-0 shrink-0">
            <h1 className="text-[clamp(.95rem,1.35vw,1.4rem)] font-black leading-tight tracking-tight">
              โรงพยาบาลยางตลาด
            </h1>

            <p className="mt-1 text-[9px] font-semibold tracking-[.12em] text-sky-100/85 sm:text-[11px]">
              YANG TALAT HOSPITAL
            </p>
          </div>

          {/* Divider */}
          <div className="mx-2 hidden h-10 w-px shrink-0 bg-white/20 xl:block" />

          {/* Service Point - Desktop */}
          <div className="hidden min-w-0 flex-1 items-center gap-3 xl:flex">
            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center rounded-xl
                border border-white/15 bg-white/10
                text-teal-100
              "
            >
              <Stethoscope size={22} />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[10px] font-bold tracking-[.15em] text-teal-100/80">
                <Activity size={12} />
                SERVICE POINT
              </div>

              <p
                title={activePointName}
                className="
                  max-w-[350px] truncate
                  text-sm font-extrabold
                  2xl:text-base
                "
              >
                {activePointName || "กำลังโหลดจุดบริการ..."}
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT: Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Connection Status */}
          <div
            className={`
              mr-1 hidden items-center gap-2
              rounded-full border px-3 py-2
              text-[11px] font-bold 2xl:inline-flex
              ${
                healthy
                  ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-50"
                  : "border-amber-300/25 bg-amber-300/10 text-amber-50"
              }
            `}
          >
            {healthy ? <Wifi size={15} /> : <WifiOff size={15} />}

            <span
              className={`h-2 w-2 rounded-full ${
                healthy ? "bg-emerald-300" : "bg-amber-300"
              }`}
            />

            {healthy ? "เชื่อมต่อระบบคิว" : "กำลังตรวจสอบข้อมูล"}
          </div>

          {/* Refresh */}
          <button
            type="button"
            title="รีเฟรชข้อมูลคิว"
            aria-label="รีเฟรชข้อมูลคิว"
            disabled={refreshing}
            onClick={() => void onRefresh()}
            className={actionClass}
          >
            <RefreshCw size={20} className={refreshing ? "animate-spin" : ""} />
          </button>

          {/* ระบบเสียงเรียกคิวอัตโนมัติ */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundOn}
            aria-label={
              !soundOn
                ? "เปิดระบบเสียงเรียกคิว"
                : !audioReady
                  ? "กดเพื่อเปิดเสียงให้พร้อมใช้งาน"
                  : "ปิดระบบเสียงเรียกคิว"
            }
            title={
              !soundOn
                ? "ปิดระบบเสียง"
                : audioReady
                  ? "พร้อมเรียกคิวอัตโนมัติ"
                  : "คลิกเพื่อเปิดเสียง"
            }
            className={`
    ${actionClass}
    relative
    ${
      !soundOn
        ? "border-white/15 bg-white/5 text-white/60"
        : audioReady
          ? "border-emerald-300/50 bg-emerald-500/25 text-emerald-100"
          : "border-amber-300/50 bg-amber-500/20 text-amber-100"
    }
  `}
          >
            {soundOn ? <Volume2 size={21} /> : <VolumeX size={21} />}

            {soundOn && (
              <span
                aria-hidden="true"
                className={`
        absolute right-1 top-1
        h-2.5 w-2.5 rounded-full
        ${audioReady ? "bg-emerald-300" : "animate-pulse bg-amber-300"}
      `}
              />
            )}
          </button>

          {/* Settings */}
          <button
            type="button"
            title="ตั้งค่าจุดบริการ"
            aria-label="ตั้งค่าจุดบริการ"
            onClick={onOpenSettings}
            className={actionClass}
          >
            <Settings2 size={21} />
          </button>

          {/* Fullscreen */}
          <button
            type="button"
            title={fullscreen ? "ออกจากโหมดเต็มหน้าจอ" : "แสดงเต็มหน้าจอ"}
            aria-label={fullscreen ? "ออกจากโหมดเต็มหน้าจอ" : "แสดงเต็มหน้าจอ"}
            onClick={() => void onToggleFullscreen()}
            className={actionClass}
          >
            {fullscreen ? <Minimize2 size={21} /> : <Maximize2 size={21} />}
          </button>
        </div>
      </div>

      {/* MOBILE / TABLET SERVICE POINT */}
      <div
        className="
          flex min-w-0 items-center justify-between gap-3
          border-t border-white/10 bg-black/10
          px-4 py-2.5
          sm:px-5 xl:hidden
        "
      >
        <div className="flex min-w-0 items-center gap-2">
          <Stethoscope size={17} className="shrink-0 text-teal-200" />

          <span className="shrink-0 text-xs font-medium text-sky-100">
            จุดบริการ:
          </span>

          <span
            title={activePointName}
            className="truncate text-sm font-extrabold"
          >
            {activePointName || "กำลังโหลด..."}
          </span>
        </div>

        <span
          title={healthy ? "เชื่อมต่อปกติ" : "กำลังตรวจสอบข้อมูล"}
          className={`h-2.5 w-2.5 shrink-0 rounded-full ${
            healthy ? "bg-emerald-300" : "bg-amber-300"
          }`}
        />
      </div>

      {/* Bottom Accent */}
      <div
        className="
          h-[3px] w-full
          bg-gradient-to-r
          from-cyan-400 via-teal-300 to-emerald-400
        "
      />
    </header>
  );
}

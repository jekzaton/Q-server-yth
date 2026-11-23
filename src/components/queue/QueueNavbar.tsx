"use client";

import { useEffect, useRef, useState } from "react";
import type { ServicePoint } from "@/lib/types";
import {
  Activity,
  Check,
  ChevronDown,
  Hospital,
  MapPin,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings2,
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
  servicePointId: string;
  points: ServicePoint[];
  onChangePoint: (id: string) => void;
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
  servicePointId,
  points,
  onChangePoint,
}: QueueNavbarProps) {
  const [pointMenuOpen, setPointMenuOpen] = useState(false);
  const [pointSearch, setPointSearch] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedId = String(servicePointId);
  const availablePoints = points.map((point) => ({
    id: String(point.id),
    name: String(point.name),
  }));
  const selectedInList = availablePoints.some(
    (point) => point.id === selectedId,
  );
  const allPoints = selectedInList
    ? availablePoints
    : [
        { id: selectedId, name: activePointName || `จุดบริการ ${selectedId}` },
        ...availablePoints,
      ];
  const visiblePoints = allPoints.filter((point) =>
    `${point.name} ${point.id}`
      .toLocaleLowerCase()
      .includes(pointSearch.trim().toLocaleLowerCase()),
  );

  useEffect(() => {
    if (!pointMenuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setPointMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPointMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pointMenuOpen]);

  useEffect(() => {
    if (pointMenuOpen) inputRef.current?.focus();
    else setPointSearch("");
  }, [pointMenuOpen]);

  const choosePoint = (id: string) => {
    setPointMenuOpen(false);
    if (id !== selectedId) onChangePoint(id);
  };

  const actionClass =
    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
    "border border-white/15 bg-white/10 text-white transition-colors " +
    "hover:border-white/30 hover:bg-white/20 active:scale-95 " +
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 " +
    "focus-visible:outline-teal-200 disabled:cursor-not-allowed disabled:opacity-50 " +
    "sm:h-11 sm:w-11";

  return (
    <header className="relative z-30 w-full min-w-0 bg-gradient-to-r from-[#06395f] via-[#08618c] to-[#078b91] text-white shadow-[0_8px_30px_rgba(0,60,100,.18)]">
      <div className="flex min-h-[80px] flex-wrap items-center gap-3 px-3 py-3 sm:px-5 lg:px-7 2xl:px-9">
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white text-[#076b93] shadow-lg shadow-black/10 sm:h-12 sm:w-12">
            <Hospital size={28} strokeWidth={1.8} />
          </div>
          <div>
            <h1 className="text-base font-black leading-tight tracking-tight 2xl:text-xl">
              โรงพยาบาลยางตลาด
            </h1>
            <p className="mt-1 text-[9px] font-semibold tracking-[.12em] text-sky-100/85 sm:text-[11px]">
              YANG TALAT HOSPITAL
            </p>
          </div>
        </div>

        <div className="mx-1 hidden h-10 w-px shrink-0 bg-white/20 lg:block" />

        {/* Custom dropdown: no native select popup, so colors remain consistent. */}
        <div
          ref={menuRef}
          className="relative order-3 w-full min-w-0 lg:order-none lg:w-auto lg:min-w-[260px] lg:max-w-[650px] lg:flex-[1_1_390px]"
        >
          <button
            ref={triggerRef}
            type="button"
            aria-label="เลือกจุดบริการ"
            aria-haspopup="dialog"
            aria-expanded={pointMenuOpen}
            onClick={() => setPointMenuOpen((open) => !open)}
            className={`flex min-h-[62px] w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left shadow-sm backdrop-blur-md transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-200 ${pointMenuOpen ? "border-teal-200/80 bg-white/20 ring-2 ring-teal-300/20" : "border-white/20 bg-white/10 hover:border-teal-200/50 hover:bg-white/15"}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-400/20 text-teal-100">
              <MapPin size={21} strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="mb-1 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold tracking-[.12em] text-teal-100/90">
                <Activity size={12} /> SERVICE POINT
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 tracking-normal text-teal-100">
                  ID {selectedId}
                </span>
              </span>
              <span className="block whitespace-normal break-words text-sm font-extrabold leading-snug text-white 2xl:text-base">
                {activePointName || `จุดบริการ ${selectedId}`}
              </span>
            </span>
            <ChevronDown
              size={19}
              className={`shrink-0 text-teal-100 transition-transform ${pointMenuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {pointMenuOpen && (
            <div
              role="dialog"
              aria-label="เลือกจุดบริการที่แสดงคิว"
              className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-sky-100 bg-white text-slate-800 shadow-[0_22px_65px_rgba(0,32,60,.28)]"
            >
              <div className="border-b border-slate-100 bg-slate-50 p-3">
                <div className="mb-2 text-xs font-extrabold text-slate-600">
                  เลือกจุดบริการที่จะแสดงบนจอนี้
                </div>
                <input
                  ref={inputRef}
                  type="search"
                  value={pointSearch}
                  onChange={(event) => setPointSearch(event.target.value)}
                  placeholder="ค้นหาชื่อหรือรหัสจุดบริการ..."
                  aria-label="ค้นหาจุดบริการ"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>
              <div className="max-h-[min(48vh,340px)] overflow-y-auto overscroll-contain p-2">
                {visiblePoints.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-slate-500">
                    ไม่พบจุดบริการที่ค้นหา
                  </p>
                ) : (
                  visiblePoints.map((point) => {
                    const selected = point.id === selectedId;
                    return (
                      <button
                        key={point.id}
                        type="button"
                        onClick={() => choosePoint(point.id)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${selected ? "bg-teal-50 text-teal-900" : "text-slate-700 hover:bg-sky-50"}`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${selected ? "bg-teal-100 text-teal-700" : "bg-slate-100 text-slate-500"}`}
                        >
                          <MapPin size={17} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block whitespace-normal break-words text-sm font-bold leading-snug">
                            {point.name}
                          </span>
                          <span className="block text-xs text-slate-500">
                            Service Point ID {point.id}
                          </span>
                        </span>
                        {selected && (
                          <Check size={19} className="shrink-0 text-teal-600" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className={`mr-1 hidden items-center gap-2 rounded-full border px-3 py-2 text-[11px] font-bold 2xl:inline-flex ${healthy ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-50" : "border-amber-300/25 bg-amber-300/10 text-amber-50"}`}
          >
            {healthy ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span
              className={`h-2 w-2 rounded-full ${healthy ? "bg-emerald-300" : "bg-amber-300"}`}
            />
            {healthy ? "เชื่อมต่อระบบคิว" : "กำลังตรวจสอบข้อมูล"}
          </div>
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
            className={`${actionClass} relative ${!soundOn ? "border-white/15 bg-white/5 text-white/60" : audioReady ? "border-emerald-300/50 bg-emerald-500/25 text-emerald-100" : "border-amber-300/50 bg-amber-500/20 text-amber-100"}`}
          >
            {soundOn ? <Volume2 size={21} /> : <VolumeX size={21} />}
            {soundOn && (
              <span
                aria-hidden="true"
                className={`absolute right-1 top-1 h-2.5 w-2.5 rounded-full ${audioReady ? "bg-emerald-300" : "animate-pulse bg-amber-300"}`}
              />
            )}
          </button>
          <button
            type="button"
            title="ตั้งค่าจุดบริการ"
            aria-label="ตั้งค่าจุดบริการ"
            onClick={onOpenSettings}
            className={actionClass}
          >
            <Settings2 size={21} />
          </button>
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
      <div className="h-[3px] w-full bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400" />
    </header>
  );
}

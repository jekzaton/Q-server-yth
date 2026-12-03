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
  Search,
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
    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " +
    "text-white/90 transition-colors " +
    "hover:bg-white/15 hover:text-white active:scale-95 " +
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 " +
    "focus-visible:outline-teal-200 disabled:cursor-not-allowed disabled:opacity-45 " +
    "sm:h-10 sm:w-10";

  return (
    <header className="relative z-30 w-full min-w-0 bg-gradient-to-r from-[#043456] via-[#075d85] to-[#008d86] text-white shadow-[0_8px_28px_rgba(4,52,86,0.22)]">
      {/* ลวดลายวงกลมจางๆ ด้านขวาเพิ่มมิติ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full border-[24px] border-white/[0.04]"
      />

      <div className="relative flex min-h-[74px] flex-wrap items-center gap-3 px-3 py-2.5 sm:px-5 lg:px-6">
        {/* โลโก้และชื่อโรงพยาบาล */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-white to-sky-50 text-[#065683] shadow-[0_6px_16px_rgba(0,0,0,0.16)] ring-1 ring-inset ring-white sm:h-12 sm:w-12">
            <Hospital size={26} strokeWidth={2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-black leading-tight tracking-tight text-white sm:text-lg 2xl:text-xl">
              โรงพยาบาลยางตลาด
            </h1>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
              <p className="text-[10px] font-bold tracking-[0.14em] text-sky-100/85 sm:text-[11px]">
                YANGTALAD HOSPITAL
              </p>
            </div>
          </div>
        </div>

        <div className="mx-1 hidden h-9 w-px shrink-0 bg-white/15 lg:block" />

        {/* ตัวเลือกจุดบริการ (Service Point Dropdown) */}
        <div
          ref={menuRef}
          className="relative order-3 w-full min-w-0 lg:order-none lg:w-auto lg:min-w-[270px] lg:max-w-[620px] lg:flex-[1_1_380px]"
        >
          <button
            ref={triggerRef}
            type="button"
            aria-label="เลือกจุดบริการ"
            aria-haspopup="dialog"
            aria-expanded={pointMenuOpen}
            onClick={() => setPointMenuOpen((open) => !open)}
            className={`flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-200 ${
              pointMenuOpen
                ? "border-teal-200/80 bg-[#042d4c]/80 ring-2 ring-teal-300/25"
                : "border-white/20 bg-[#042d4c]/45 hover:border-teal-200/55 hover:bg-[#042d4c]/65"
            }`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400/30 to-sky-400/20 text-teal-200 ring-1 ring-inset ring-white/15">
              <MapPin size={19} strokeWidth={2.2} aria-hidden="true" />
            </span>

            <span className="min-w-0 flex-1">
              <span className="mb-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold tracking-[0.12em] text-teal-200/95">
                <Activity size={11} aria-hidden="true" />
                <span>SERVICE POINT</span>
                <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-black tracking-normal text-white">
                  ID {selectedId}
                </span>
              </span>
              <span className="block truncate text-sm font-black leading-snug text-white sm:text-[15px]">
                {activePointName || `จุดบริการ ${selectedId}`}
              </span>
            </span>

            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-teal-100">
              <ChevronDown
                size={17}
                className={`transition-transform duration-200 ${pointMenuOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </span>
          </button>

          {pointMenuOpen && (
            <div
              role="dialog"
              aria-label="เลือกจุดบริการที่แสดงคิว"
              className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-slate-800 shadow-[0_24px_60px_rgba(4,40,70,0.3)]"
            >
              <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-sky-50/50 p-3">
                <div className="mb-2 flex items-center justify-between text-xs font-extrabold text-[#0f3554]">
                  <span>เลือกจุดบริการที่จะแสดงบนจอนี้</span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {visiblePoints.length} จุดบริการ
                  </span>
                </div>
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="search"
                    value={pointSearch}
                    onChange={(event) => setPointSearch(event.target.value)}
                    placeholder="ค้นหาชื่อหรือรหัสจุดบริการ..."
                    aria-label="ค้นหาจุดบริการ"
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400 focus:border-[#07718b] focus:ring-2 focus:ring-teal-100"
                  />
                </div>
              </div>

              <div className="max-h-[min(48vh,340px)] space-y-1 overflow-y-auto overscroll-contain p-2">
                {visiblePoints.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm font-semibold text-slate-400">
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
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          selected
                            ? "bg-gradient-to-r from-[#eef8ff] to-[#e9fbf7] text-[#064b77] ring-1 ring-inset ring-teal-200"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            selected
                              ? "bg-gradient-to-br from-[#064b77] to-[#009c91] text-white shadow-xs"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          <MapPin size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-extrabold leading-snug">
                            {point.name}
                          </span>
                          <span className="block text-[11px] font-semibold text-slate-400">
                            Service Point ID {point.id}
                          </span>
                        </span>
                        {selected && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-white">
                            <Check
                              size={14}
                              strokeWidth={3}
                              aria-hidden="true"
                            />
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* สถานะเชื่อมต่อและกลุ่มปุ่มควบคุมด้านขวา */}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div
            className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-extrabold xl:inline-flex ${
              healthy
                ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-50"
                : "border-amber-300/35 bg-amber-400/15 text-amber-50"
            }`}
          >
            {healthy ? (
              <Wifi size={14} aria-hidden="true" />
            ) : (
              <WifiOff size={14} aria-hidden="true" />
            )}
            <span
              className={`h-2 w-2 rounded-full ${
                healthy
                  ? "bg-emerald-300 shadow-[0_0_8px_#6ee7b7]"
                  : "bg-amber-300"
              }`}
            />
            <span>{healthy ? "เชื่อมต่อระบบคิว" : "กำลังตรวจสอบข้อมูล"}</span>
          </div>

          <div className="flex items-center gap-1 rounded-2xl border border-white/15 bg-black/15 p-1">
            <button
              type="button"
              title="รีเฟรชข้อมูลคิว"
              aria-label="รีเฟรชข้อมูลคิว"
              disabled={refreshing}
              onClick={() => void onRefresh()}
              className={actionClass}
            >
              <RefreshCw
                size={18}
                className={refreshing ? "animate-spin" : ""}
                aria-hidden="true"
              />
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
              className={`${actionClass} relative ${
                !soundOn
                  ? "bg-white/5 text-white/50"
                  : audioReady
                    ? "bg-emerald-500/25 text-emerald-100 ring-1 ring-inset ring-emerald-300/40"
                    : "bg-amber-500/25 text-amber-100 ring-1 ring-inset ring-amber-300/50"
              }`}
            >
              {soundOn ? (
                <Volume2 size={19} aria-hidden="true" />
              ) : (
                <VolumeX size={19} aria-hidden="true" />
              )}
              {soundOn && (
                <span
                  aria-hidden="true"
                  className={`absolute right-1.5 top-1.5 h-2 w-2 rounded-full ${
                    audioReady
                      ? "bg-emerald-300 shadow-[0_0_6px_#6ee7b7]"
                      : "animate-pulse bg-amber-300"
                  }`}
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
              <Settings2 size={19} aria-hidden="true" />
            </button>

            <button
              type="button"
              title={fullscreen ? "ออกจากโหมดเต็มหน้าจอ" : "แสดงเต็มหน้าจอ"}
              aria-label={
                fullscreen ? "ออกจากโหมดเต็มหน้าจอ" : "แสดงเต็มหน้าจอ"
              }
              onClick={() => void onToggleFullscreen()}
              className={actionClass}
            >
              {fullscreen ? (
                <Minimize2 size={19} aria-hidden="true" />
              ) : (
                <Maximize2 size={19} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* แถบสีเรืองแสงด้านล่าง Navbar */}
      <div className="h-[3px] w-full bg-gradient-to-r from-sky-300 via-teal-200 to-emerald-300" />
    </header>
  );
}

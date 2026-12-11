"use client";

import React, { useEffect, useState, useRef, useCallback, memo } from "react";
import {
  Volume2,
  VolumeX,
  MapPin,
  ChevronDown,
  Check,
  Server,
  PlayCircle,
  Maximize2,
  Minimize2,
} from "lucide-react";
import type {
  EndpointConfig,
  ServicePointOption,
} from "./EndpointSelectorModal";
import { APP_INFO } from "@/lib/constant";

export interface QueueNavbarProps {
  audioUnlocked: boolean;
  onUnlockAudio: () => void;
  onTestVoice: () => void;
  isAnnouncing?: boolean;
  endpointConfig: EndpointConfig;
  servicePoints: ServicePointOption[];
  onSelectServicePoint: (spId: string, spName: string) => void;
  onOpenEndpointModal: () => void;
}

const QueueNavbar = memo(function QueueNavbar({
  audioUnlocked,
  onUnlockAudio,
  onTestVoice,
  isAnnouncing = false,
  endpointConfig,
  servicePoints,
  onSelectServicePoint,
  onOpenEndpointModal,
}: QueueNavbarProps) {
  const [now, setNow] = useState<string>("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [logoSrc, setLogoSrc] = useState<string>("/images/lghos.png");
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const dynamicTitle =
    endpointConfig.servicePointId === "ALL"
      ? "ระบบเรียกคิวบริการทุกจุดบริการ"
      : `ระบบเรียกคิว${endpointConfig.servicePointName}`;

  // ตรงส่วน dynamicSubtitle:
  const dynamicSubtitle = endpointConfig.serverUrl
    ? `${APP_INFO.organization} • เชื่อมต่อ: ${endpointConfig.serverUrl}`
    : `${APP_INFO.organization} • กรุณารอเรียกหมายเลขตามลำดับ`;

  useEffect(() => {
    const updateClock = () => {
      const formatter = new Intl.DateTimeFormat("th-TH", {
        dateStyle: "medium",
        timeStyle: "medium",
      });
      setNow(formatter.format(new Date()));
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkFullscreen = () => {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      const isApiFullscreen = Boolean(
        doc.fullscreenElement || doc.webkitFullscreenElement,
      );
      const isWindowFullscreen =
        window.innerHeight >= screen.height - 2 &&
        window.innerWidth >= screen.width - 2;
      setIsFullscreen(isApiFullscreen || isWindowFullscreen);
    };

    checkFullscreen();
    document.addEventListener("fullscreenchange", checkFullscreen);
    document.addEventListener("webkitfullscreenchange", checkFullscreen);
    window.addEventListener("resize", checkFullscreen);

    return () => {
      document.removeEventListener("fullscreenchange", checkFullscreen);
      document.removeEventListener("webkitfullscreenchange", checkFullscreen);
      window.removeEventListener("resize", checkFullscreen);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void>;
      };
      const el = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };

      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
      } else {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
      }
    } catch {
      // ข้ามหากเบราว์เซอร์บล็อก
    }
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  const handleChoose = (id: string, name: string) => {
    onSelectServicePoint(id, name);
    setDropdownOpen(false);
  };

  return (
    <header className="h-16 shrink-0 px-5 bg-slate-950/90 border-b border-white/10 flex items-center justify-between gap-4 relative z-30">
      {/* ซ้าย: โลโก้หน่วยงานและหัวข้อ */}
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-11 h-11 rounded-xl bg-white/95 border border-white/20 p-1 flex items-center justify-center shrink-0 shadow-sm overflow-hidden">
          <img
            src={logoSrc}
            alt="โลโก้หน่วยงาน"
            decoding="async"
            onError={() => {
              if (logoSrc !== "/images/logo-icon.svg") {
                setLogoSrc("/images/logo-icon.svg");
              }
            }}
            className="w-full h-full object-contain"
          />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg lg:text-xl font-bold tracking-tight text-white truncate">
            {dynamicTitle}
          </h1>
          <p className="text-xs text-slate-400 truncate">{dynamicSubtitle}</p>
        </div>
      </div>

      {/* ขวา: Dropdown จุดบริการ / สถานะเสียง / ทดสอบเสียง / เต็มจอ / นาฬิกา */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-slate-100 transition-colors max-w-[240px]"
          >
            <MapPin className="w-3.5 h-3.5 text-teal-300 shrink-0" />
            <span className="truncate">{endpointConfig.servicePointName}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform duration-150 ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {dropdownOpen && (
            <div
              role="listbox"
              className="absolute right-0 mt-2 w-72 rounded-2xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden z-50"
            >
              <div className="px-3.5 py-2.5 bg-slate-950/90 border-b border-white/10 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  เลือกจุดบริการที่แสดงผล
                </span>
                <span className="text-[11px] text-teal-300">
                  {servicePoints.length} จุด
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                <button
                  type="button"
                  role="option"
                  aria-selected={endpointConfig.servicePointId === "ALL"}
                  onClick={() => handleChoose("ALL", "ทุกจุดบริการ (ทั้งหมด)")}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                    endpointConfig.servicePointId === "ALL"
                      ? "bg-teal-500/20 text-teal-200 font-bold border border-teal-400/30"
                      : "text-slate-200 hover:bg-white/[0.07]"
                  }`}
                >
                  <span className="truncate">ทุกจุดบริการ (ทั้งหมด)</span>
                  {endpointConfig.servicePointId === "ALL" && (
                    <Check className="w-4 h-4 text-teal-300 shrink-0" />
                  )}
                </button>

                {servicePoints.map((sp) => {
                  const isSelected = endpointConfig.servicePointId === sp.id;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => handleChoose(sp.id, sp.name)}
                      className={`w-full text-left px-3 py-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                        isSelected
                          ? "bg-teal-500/20 text-teal-200 font-bold border border-teal-400/30"
                          : "text-slate-200 hover:bg-white/[0.07]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate">{sp.name}</div>
                        {sp.code && (
                          <div className="text-[10px] text-slate-400">
                            รหัส: {sp.code}
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-teal-300 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="p-2 bg-slate-950/90 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenEndpointModal();
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Server className="w-3.5 h-3.5 text-teal-400" />
                    <span>ตั้งค่า Server URL</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 truncate max-w-[110px]">
                    {endpointConfig.serverUrl || "Local"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onUnlockAudio}
          title="สถานะการปลดล็อกระบบเสียง"
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            audioUnlocked
              ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
              : "bg-amber-500/20 border-amber-400/40 text-amber-200 animate-pulse"
          }`}
        >
          {audioUnlocked ? (
            <>
              <Volume2 className="w-4 h-4" />
              <span className="hidden xl:inline">เสียงพร้อม</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4" />
              <span>เปิดเสียง</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onTestVoice}
          title="ทดสอบเล่นเสียงประกาศเรียกคิว"
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
            isAnnouncing
              ? "bg-teal-500/30 border-teal-300 text-teal-100"
              : "bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/30 text-sky-200"
          }`}
        >
          <PlayCircle
            className={`w-4 h-4 shrink-0 ${isAnnouncing ? "animate-spin" : ""}`}
          />
          <span className="hidden md:inline">
            {isAnnouncing ? "กำลังทดสอบ..." : "ทดสอบเสียง"}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          title={
            isFullscreen
              ? "ออกจากโหมดเต็มจอ (หรือกด Esc / F11)"
              : "ขยายเต็มหน้าจอ (เหมือนกด F11)"
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-slate-200 transition-colors"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="hidden lg:inline">ย่อจอ</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-teal-300 shrink-0" />
              <span className="hidden lg:inline">เต็มจอ</span>
            </>
          )}
        </button>

        {now && (
          <time className="hidden sm:block pl-1 text-sm font-medium text-slate-300 tabular-nums">
            {now}
          </time>
        )}
      </div>
    </header>
  );
});

export default QueueNavbar;

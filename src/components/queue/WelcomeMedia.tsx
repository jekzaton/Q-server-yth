"use client";

import React, { useEffect, useRef, useState, useCallback, memo } from "react";
import {
  Tv,
  HeartPulse,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
} from "lucide-react";

interface MediaItem {
  id: string;
  src: string;
  type: "video" | "image";
  title?: string;
  durationSec?: number;
}

const MEDIA_MUTE_STORAGE_KEY = "q_server_media_muted_v1";
const DEFAULT_IMAGE_SLIDE_MS = 10_000;

const WelcomeMedia = memo(function WelcomeMedia({
  isAnnouncing,
  serverUrl = "",
}: {
  isAnnouncing: boolean;
  serverUrl?: string;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  // ปิดเสียงสื่อเป็นค่าเริ่มต้น (true = ปิดเสียง)
  const [isMuted, setIsMuted] = useState(true);
  // เปิดการเลื่อนอัตโนมัติเป็นค่าเริ่มต้น
  const [isAutoPlay, setIsAutoPlay] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  // โหลดค่าสถานะปิด/เปิดเสียงที่ผู้ใช้เลือกไว้ล่าสุด (ค่าเริ่มต้นยังคงปิดเสียง)
  useEffect(() => {
    try {
      const savedMute = localStorage.getItem(MEDIA_MUTE_STORAGE_KEY);
      if (savedMute !== null) {
        setIsMuted(savedMute === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MEDIA_MUTE_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // โหลดรายการสื่อจาก API
  useEffect(() => {
    const cleanBase = serverUrl.replace(/\/+$/, "");

    fetch(`${cleanBase}/api/media/items`, { cache: "no-store" })
      .then((res) => res.json())
      .then((payload) => {
        const rawList = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.items)
            ? payload.items
            : Array.isArray(payload?.data)
              ? payload.data
              : Array.isArray(payload?.media)
                ? payload.media
                : [];

        const normalized: MediaItem[] = rawList
          .map((item: Record<string, unknown>, idx: number) => {
            const filename = String(
              item.filename ?? item.fileName ?? item.name ?? "",
            ).trim();
            const directUrl = String(item.url ?? item.src ?? "").trim();
            const mime = String(item.mimeType ?? item.type ?? "").toLowerCase();

            const src = directUrl
              ? directUrl.startsWith("http")
                ? directUrl
                : `${cleanBase}${directUrl.startsWith("/") ? "" : "/"}${directUrl}`
              : filename
                ? `${cleanBase}/api/media/${encodeURIComponent(filename)}`
                : "";

            const isVideo =
              mime.includes("video") ||
              /\.(mp4|webm|ogg|mov)$/i.test(filename || directUrl);

            const durationRaw = Number(item.duration ?? item.durationSec ?? 0);

            return {
              id: String(item.id ?? idx),
              src,
              type: isVideo ? ("video" as const) : ("image" as const),
              title: item.title ? String(item.title) : undefined,
              durationSec: durationRaw > 0 ? durationRaw : undefined,
            };
          })
          .filter((m: MediaItem) => m.src.length > 0);

        setItems(normalized);
        setCurrentIndex(0);
      })
      .catch(() => setItems([]));
  }, [serverUrl]);

  const currentItem = items[currentIndex];

  const handleNext = useCallback(() => {
    if (items.length === 0) return;
    if (items.length === 1) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
      return;
    }
    setCurrentIndex((prev) => (prev + 1) % items.length);
  }, [items.length]);

  const handlePrev = useCallback(() => {
    if (items.length === 0) return;
    if (items.length === 1) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
      return;
    }
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  }, [items.length]);

  // ควบคุมการปิด/เปิดเสียง และลดเสียงอัตโนมัติ (Audio Ducking) เมื่อเรียกคิว
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    video.volume = isMuted ? 0 : isAnnouncing ? 0.08 : 0.65;
  }, [isMuted, isAnnouncing, currentItem?.src]);

  // ตั้งเวลาเลื่อนอัตโนมัติสำหรับสื่อที่เป็นรูปภาพ (เมื่อเปิด AutoPlay)
  useEffect(() => {
    if (!currentItem || currentItem.type !== "image" || !isAutoPlay) return;
    if (items.length <= 1) return;

    const delayMs =
      (currentItem.durationSec ?? 10) * 1000 || DEFAULT_IMAGE_SLIDE_MS;
    const timer = setTimeout(handleNext, delayMs);
    return () => clearTimeout(timer);
  }, [currentItem, isAutoPlay, items.length, handleNext]);

  // กรณีไม่มีสื่อแสดงหน้าจอต้อนรับ
  if (!currentItem) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-slate-900 via-slate-950 to-teal-950/80 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 rounded-3xl bg-teal-500/15 border border-teal-400/25 flex items-center justify-center mb-5 shadow-lg shadow-teal-950/50">
          <HeartPulse className="w-10 h-10 text-teal-300" />
        </div>
        <h2 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
          ยินดีต้อนรับสู่บริการผู้ป่วยนอก
        </h2>
        <p className="mt-2 max-w-md text-sm lg:text-base text-slate-400 leading-relaxed">
          กรุณานั่งรอในบริเวณที่จัดเตรียมไว้
          เจ้าหน้าที่จะเรียกหมายเลขคิวของท่านตามลำดับ
        </p>
        <div className="mt-6 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-slate-400">
          <Tv className="w-3.5 h-3.5 text-teal-400" />
          <span>สามารถอัปโหลดวิดีโอประชาสัมพันธ์ได้ที่เมนู /admin/media</span>
        </div>
      </div>
    );
  }

  return (
    <div className="group relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
      {/* พื้นที่แสดงวิดีโอหรือรูปภาพ */}
      {currentItem.type === "video" ? (
        <video
          ref={videoRef}
          key={currentItem.src}
          src={currentItem.src}
          autoPlay
          muted={isMuted}
          loop={!isAutoPlay || items.length <= 1}
          playsInline
          preload="auto"
          onEnded={() => {
            if (isAutoPlay) handleNext();
          }}
          onError={handleNext}
          style={{ transform: "translateZ(0)", willChange: "transform" }}
          className="w-full h-full object-contain"
        />
      ) : (
        <img
          src={currentItem.src}
          alt={currentItem.title || "สื่อประชาสัมพันธ์"}
          className="w-full h-full object-contain"
        />
      )}

      {/* แถบควบคุมสื่อด้านล่าง (ลอยตัว น้ำหนักเบา ไม่กิน GPU) */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-3">
        {/* ซ้าย: ปุ่มเปิด/ปิดเสียงสื่อ + สถานะ */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={toggleMute}
            title={isMuted ? "คลิกเพื่อเปิดเสียงสื่อ" : "คลิกเพื่อปิดเสียงสื่อ"}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              isMuted
                ? "bg-slate-900/90 border-white/15 text-slate-300 hover:text-white hover:border-white/30"
                : "bg-teal-500/25 border-teal-400/50 text-teal-200"
            }`}
          >
            {isMuted ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span>ปิดเสียงสื่อ</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                <span>เปิดเสียงสื่อ</span>
              </>
            )}
          </button>

          {currentItem.title && (
            <span className="hidden sm:inline-block text-xs text-slate-300/90 truncate max-w-[220px]">
              {currentItem.title}
            </span>
          )}
        </div>

        {/* กลาง: จุดบอกลำดับสื่อ (คลิกเลือกสไลด์ได้โดยตรง) */}
        {items.length > 1 && (
          <div className="flex items-center gap-1.5">
            {items.map((item, idx) => {
              const active = idx === currentIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`เล่นสื่อรายการที่ ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    active
                      ? "w-6 bg-teal-400"
                      : "w-2 bg-white/35 hover:bg-white/65"
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* ขวา: ปุ่มเลื่อนเอง (ก่อนหน้า / ถัดไป) และปุ่มเลื่อนอัตโนมัติ */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsAutoPlay((prev) => !prev)}
            title={
              isAutoPlay
                ? "กำลังเลื่อนสื่ออัตโนมัติ (คลิกเพื่อหยุดเลื่อนอัตโนมัติ)"
                : "หยุดเลื่อนอัตโนมัติ (คลิกเพื่อเลื่อนอัตโนมัติ)"
            }
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
              isAutoPlay
                ? "bg-white/10 border-white/15 text-teal-200 hover:bg-white/20"
                : "bg-amber-500/20 border-amber-400/40 text-amber-200"
            }`}
          >
            {isAutoPlay ? (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span className="hidden md:inline">อัตโนมัติ</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" />
                <span className="hidden md:inline">เลื่อนเอง</span>
              </>
            )}
          </button>

          {items.length > 1 && (
            <div className="inline-flex items-center rounded-xl bg-slate-900/90 border border-white/15 overflow-hidden">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="สื่อก่อนหน้า"
                title="สื่อก่อนหน้า"
                className="p-1.5 text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-1.5 text-[11px] font-mono text-slate-400 tabular-nums">
                {currentIndex + 1}/{items.length}
              </span>
              <button
                type="button"
                onClick={handleNext}
                aria-label="สื่อถัดไป"
                title="สื่อถัดไป"
                className="p-1.5 text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default WelcomeMedia;

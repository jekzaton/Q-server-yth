"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Expand,
  HeartPulse,
  MonitorPlay,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { MediaSlide } from "@/lib/media/model";

type Props = {
  // Pass the actual dashboard service point ID, e.g. 103.
  servicePointId?: string | number;
};

const REFRESH_MS = 5_000;
const CHANNEL_NAME = "yth-media-updated";

function fingerprint(items: MediaSlide[]): string {
  return JSON.stringify(items);
}

export default function WelcomeMedia({ servicePointId }: Props) {
  const [items, setItems] = useState<MediaSlide[]>([]);
  const [active, setActive] = useState(0);
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const playerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const activeIdRef = useRef<string | null>(null);
  const signatureRef = useRef<string | null>(null);

  // const currentPoint = servicePointId == null ? "" : String(servicePointId);
  const currentPoint = String(servicePointId);
  const slide = items[active];

  useEffect(() => {
    activeIdRef.current = slide?.id ?? null;
  }, [slide?.id]);

  const itemsSnapshotRef = useRef<MediaSlide[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    let stopped = false;
    let busy = false;
    let reloadRequested = false;

    signatureRef.current = null;
    itemsSnapshotRef.current = [];
    activeIdRef.current = null;

    setItems([]);
    setActive(0);
    setFailedIds([]);
    setLoading(true);

    async function loadMedia() {
      if (stopped || controller.signal.aborted) return;

      // หากมีการแจ้งเปลี่ยนสื่อระหว่างโหลด
      // ให้โหลดใหม่อีกครั้งหลังคำขอปัจจุบันจบ
      if (busy) {
        reloadRequested = true;
        return;
      }

      busy = true;

      try {
        const params = new URLSearchParams({
          servicePointId: currentPoint,
        });

        const response = await fetch(`/api/media/items?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`โหลดสื่อไม่สำเร็จ (${response.status})`);
        }

        const data = (await response.json()) as {
          items?: MediaSlide[];
        };

        if (stopped || controller.signal.aborted) return;

        if (!Array.isArray(data.items)) {
          throw new Error("ข้อมูลสื่อไม่ถูกต้อง");
        }

        // กรองข้อมูลอีกชั้นหนึ่ง
        const scoped = data.items.filter((item) => {
          if (!item.enabled) return false;

          const targets = item.servicePointIds;

          return (
            Array.isArray(targets) &&
            (targets.length === 0 || targets.map(String).includes(currentPoint))
          );
        });

        const signature = fingerprint(scoped);

        if (signature !== signatureRef.current) {
          const previousItems = itemsSnapshotRef.current;

          const currentId = activeIdRef.current;

          const index = currentId
            ? scoped.findIndex((item) => item.id === currentId)
            : -1;

          signatureRef.current = signature;
          itemsSnapshotRef.current = scoped;

          // เปลี่ยน State เมื่อรายการสื่อเปลี่ยนจริง
          setItems(scoped);
          setActive(index >= 0 ? index : 0);

          setFailedIds((previous) =>
            previous.filter((id) => {
              const oldItem = previousItems.find((item) => item.id === id);

              const newItem = scoped.find((item) => item.id === id);

              return !!oldItem && !!newItem && oldItem.src === newItem.src;
            }),
          );

          console.info("[WELCOME MEDIA] Updated", {
            servicePointId: currentPoint,
            count: scoped.length,
          });
        }

        setLoading(false);
      } catch (error) {
        if (!stopped && !controller.signal.aborted) {
          console.warn("[WELCOME MEDIA]", error);
          setLoading(false);
        }
      } finally {
        busy = false;

        if (reloadRequested && !stopped && !controller.signal.aborted) {
          reloadRequested = false;
          void loadMedia();
        }
      }
    }

    // โหลดทันทีเมื่อเปิดหน้า
    void loadMedia();

    // ตรวจรายการใหม่ทุก 5 วินาที
    const timer = window.setInterval(() => {
      void loadMedia();
    }, REFRESH_MS);

    const onRefresh = () => {
      void loadMedia();
    };

    const onVisible = () => {
      if (!document.hidden) {
        void loadMedia();
      }
    };

    window.addEventListener("focus", onRefresh);

    // รับ Event จาก Admin บนหน้าเดียวกัน
    window.addEventListener(CHANNEL_NAME, onRefresh);

    document.addEventListener("visibilitychange", onVisible);

    // รับ Event จาก Admin อีกแท็บใน Origin เดียวกัน
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel(CHANNEL_NAME)
        : null;

    if (channel) {
      channel.onmessage = onRefresh;
    }

    return () => {
      stopped = true;
      controller.abort();

      window.clearInterval(timer);
      window.removeEventListener("focus", onRefresh);
      window.removeEventListener(CHANNEL_NAME, onRefresh);

      document.removeEventListener("visibilitychange", onVisible);

      channel?.close();
    };
  }, [currentPoint]);

  const move = useCallback(
    (direction: number) => {
      if (!items.length) return;
      setActive((current) => {
        for (let i = 1; i <= items.length; i++) {
          const index =
            (current + ((direction * i) % items.length) + items.length) %
            items.length;
          if (!failedIds.includes(items[index].id)) return index;
        }
        return current;
      });
    },
    [items, failedIds],
  );

  const next = useCallback(() => move(1), [move]);

  useEffect(() => {
    if (paused || !slide || slide.type === "video" || items.length < 2) return;
    const timer = window.setTimeout(next, slide.durationMs || 12000);
    return () => window.clearTimeout(timer);
  }, [slide, paused, next, items.length]);

  useEffect(() => {
    if (slide?.type !== "video" || !videoRef.current) return;
    if (paused) videoRef.current.pause();
    else
      void videoRef.current.play().catch(() => {
        // Muted autoplay is normally supported; unmuted playback may be blocked.
      });
  }, [slide?.id, slide?.src, slide?.type, paused, muted]);

  function skipBroken() {
    if (!slide) return;
    setFailedIds((old) => (old.includes(slide.id) ? old : [...old, slide.id]));
    next();
  }

  async function fullscreen() {
    if (!playerRef.current) return;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await playerRef.current.requestFullscreen();
    } catch (error) {
      console.warn("[WELCOME MEDIA] fullscreen", error);
    }
  }

  const playable = items.some((item) => !failedIds.includes(item.id));

  return (
    <section
      ref={playerRef}
      className="relative isolate flex min-h-[460px] w-full flex-1 flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-[#062e52] via-[#086588] to-[#008f88] text-white shadow-xl"
      aria-label="สื่อประชาสัมพันธ์โรงพยาบาล"
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(94,234,212,.2),transparent_40%)]" />
      {slide?.type === "image" && slide.src && playable && (
        <img
          key={`${slide.id}:${slide.src}`}
          src={slide.src}
          alt={slide.title.join(" ")}
          onError={skipBroken}
          className={`absolute inset-0 -z-10 h-full w-full ${slide.fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      )}
      {slide?.type === "video" && slide.src && playable && (
        <video
          key={`${slide.id}:${slide.src}`}
          ref={videoRef}
          src={slide.src}
          autoPlay
          muted={muted}
          playsInline
          preload="auto"
          onEnded={next}
          onError={skipBroken}
          className={`absolute inset-0 -z-10 h-full w-full bg-black ${slide.fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      )}
      {slide?.type !== "video" && (
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-slate-900/20" />
      )}
      <div className="flex items-center justify-between gap-3 p-5 sm:p-7">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/30 px-4 py-2 text-xs font-extrabold backdrop-blur-xl sm:text-sm">
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal-300" />
          <MonitorPlay size={17} /> สื่อประชาสัมพันธ์
        </div>
        <span className="rounded-full bg-black/30 px-3 py-2 text-xs font-bold backdrop-blur-xl">
          {items.length ? `${active + 1} / ${items.length}` : "0 / 0"}
        </span>
      </div>
      {slide && slide.type !== "video" && playable && (
        <div key={slide.id} className="mt-auto px-6 pb-7 sm:px-10 sm:pb-10">
          <div className="mb-3 text-sm font-extrabold tracking-widest text-teal-200">
            {slide.eyebrow}
          </div>
          <h2 className="text-[clamp(2rem,3.4vw,4.2rem)] font-black leading-tight drop-shadow-lg">
            {slide.title[0]}
            <span className="block text-teal-200">{slide.title[1]}</span>
          </h2>
          <p className="mt-4 max-w-2xl text-[clamp(1rem,1.35vw,1.3rem)] font-medium leading-relaxed drop-shadow-lg">
            {slide.detail}
          </p>
          {slide.notes.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {slide.notes.map((note, index) => (
                <span
                  key={index}
                  className="rounded-xl border border-white/20 bg-slate-900/40 px-3 py-2 text-sm font-bold backdrop-blur"
                >
                  {note}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {(!slide || !playable) && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-5 text-center">
          <HeartPulse size={52} className="text-teal-200" />
          <h2 className="text-xl font-black">โรงพยาบาลยางตลาด</h2>
          <p className="text-sky-100">
            {loading
              ? "กำลังโหลดสื่อประชาสัมพันธ์..."
              : !playable && items.length
                ? "ไม่สามารถโหลดไฟล์สื่อได้"
                : "ยังไม่มีสื่อที่เปิดแสดง"}
          </p>
        </div>
      )}
      {slide?.type === "video" && <div className="flex-1" />}
      <div className="mt-auto border-t border-white/15 bg-[#051e32]/90 p-4 backdrop-blur-lg sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-bold">
            {slide?.category ?? "ประชาสัมพันธ์"}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="สื่อก่อนหน้า"
              title="สื่อก่อนหน้า"
              onClick={() => move(-1)}
              className="yth-player-button"
            >
              <ArrowLeft size={20} />
            </button>
            <button
              type="button"
              aria-label={paused ? "เล่นต่อ" : "หยุดชั่วคราว"}
              onClick={() => setPaused((value) => !value)}
              className="yth-player-button"
            >
              {paused ? <Play size={20} /> : <Pause size={20} />}
            </button>
            <button
              type="button"
              aria-label="สื่อถัดไป"
              onClick={next}
              className="yth-player-button"
            >
              <ArrowRight size={20} />
            </button>
            <button
              type="button"
              aria-label={muted ? "เปิดเสียงวิดีโอ" : "ปิดเสียงวิดีโอ"}
              onClick={() => setMuted((value) => !value)}
              className="yth-player-button"
            >
              {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <button
              type="button"
              aria-label="เต็มหน้าจอสื่อ"
              onClick={() => void fullscreen()}
              className="yth-player-button"
            >
              <Expand size={19} />
            </button>
          </div>
        </div>
        <div className="mt-4 flex gap-1.5">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-label={`สื่อที่ ${index + 1}`}
              onClick={() => setActive(index)}
              className={`h-1.5 flex-1 rounded-full ${index === active ? "bg-teal-300" : "bg-white/20"}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

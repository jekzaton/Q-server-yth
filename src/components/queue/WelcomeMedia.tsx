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

export default function WelcomeMedia() {
  const [items, setItems] = useState<MediaSlide[]>([]);
  const [active, setActive] = useState(0);
  const [failedIds, setFailedIds] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [loading, setLoading] = useState(true);
  const player = useRef<HTMLElement>(null);
  const activeIdRef = useRef<string | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const slide = items[active];
  useEffect(() => {
    activeIdRef.current = slide?.id ?? null;
  }, [slide?.id]);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const res = await fetch("/api/media/items", { cache: "no-store" });
        if (!res.ok) throw new Error("Cannot load media");
        const data = (await res.json()) as { items: MediaSlide[] };
        if (stopped) return;
        const currentId = activeIdRef.current;
        const found = currentId
          ? data.items.findIndex((x) => x.id === currentId)
          : 0;
        setItems(data.items);
        setActive(Math.max(0, found));
        setLoading(false);
      } catch {
        if (!stopped) setLoading(false);
      }
    }
    void load();
    const refresh = window.setInterval(() => void load(), 60_000);
    return () => {
      stopped = true;
      window.clearInterval(refresh);
    };
    // Preserve active slide by its id when the API playlist changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const move = useCallback(
    (direction: number) => {
      setActive((current) => {
        for (let i = 1; i <= items.length; i++) {
          const j = (current + direction * i + items.length * i) % items.length;
          if (!failedIds.includes(items[j].id)) return j;
        }
        return current;
      });
    },
    [items, failedIds],
  );
  const next = useCallback(() => move(1), [move]);

  useEffect(() => {
    if (paused || !slide || slide.type === "video") return;
    const timer = window.setTimeout(next, slide.durationMs ?? 12000);
    return () => window.clearTimeout(timer);
  }, [slide, paused, next]);
  useEffect(() => {
    if (!video.current || slide?.type !== "video") return;
    if (paused) video.current.pause();
    else
      void video.current.play().catch(() => {
        // User interaction may be required to permit playback on some devices.
      });
  }, [slide?.id, slide?.type, paused]);
  function skipBroken() {
    if (!slide) return;
    setFailedIds((old) => (old.includes(slide.id) ? old : [...old, slide.id]));
    next();
  }
  async function fullscreen() {
    if (!player.current) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await player.current.requestFullscreen();
  }
  const playable = items.some((x) => !failedIds.includes(x.id));
  return (
    <section
      ref={player}
      className="relative isolate flex min-h-[460px] w-full flex-1 flex-col overflow-hidden rounded-[28px] bg-gradient-to-br from-[#062e52] via-[#086588] to-[#008f88] text-white shadow-xl"
      aria-label="สื่อประชาสัมพันธ์โรงพยาบาล"
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(94,234,212,.2),transparent_40%)]" />
      {slide?.type === "image" && slide.src && playable && (
        <img
          key={slide.id}
          src={slide.src}
          alt={slide.title.join(" ")}
          onError={skipBroken}
          className={`absolute inset-0 -z-10 h-full w-full ${slide.fit === "cover" ? "object-cover" : "object-contain"}`}
        />
      )}
      {slide?.type === "video" && slide.src && playable && (
        <video
          key={slide.id}
          ref={video}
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
              {slide.notes.map((note, i) => (
                <span
                  key={i}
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
              aria-label="สื่อก่อนหน้า"
              title="สื่อก่อนหน้า"
              onClick={() => move(-1)}
              className="yth-player-button"
            >
              <ArrowLeft size={20} />
            </button>
            <button
              aria-label={paused ? "เล่นต่อ" : "หยุดชั่วคราว"}
              onClick={() => setPaused((x) => !x)}
              className="yth-player-button"
            >
              {paused ? <Play size={20} /> : <Pause size={20} />}
            </button>
            <button
              aria-label="สื่อถัดไป"
              onClick={next}
              className="yth-player-button"
            >
              <ArrowRight size={20} />
            </button>
            <button
              aria-label={muted ? "เปิดเสียงวิดีโอ" : "ปิดเสียงวิดีโอ"}
              onClick={() => setMuted((x) => !x)}
              className="yth-player-button"
            >
              {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
            </button>
            <button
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

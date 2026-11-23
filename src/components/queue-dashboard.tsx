"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleAlert,
  MonitorPlay,
  Settings2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { CurrentQueueResponse, ServicePoint } from "@/lib/types";
import WelcomeMedia from "./queue/WelcomeMedia";
import QueuePanel from "./queue/QueuePanel";
import QueueFooter from "./queue/QueueFooter";
import { bangkokDate, bangkokTime, queueTime } from "@/lib/formatDate";
import QueueNavbar from "./queue/QueueNavbar";
import useQueueAnnouncement from "@/hooks/useQueueAnnouncement";

const DEFAULT_POINT = process.env.NEXT_PUBLIC_DEFAULT_SERVICE_POINT_ID || "103";
const POLL_INTERVAL_MS = 6_000;

export function QueueDashboard() {
  const [now, setNow] = useState<Date | null>(null);
  const [servicePointId, setServicePointId] = useState(DEFAULT_POINT);
  const [points, setPoints] = useState<ServicePoint[]>([]);
  const [queue, setQueue] = useState<CurrentQueueResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastSuccess, setLastSuccess] = useState<Date | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const pollRequestRef = useRef(0);

  useEffect(() => {
    setNow(new Date());
    const clock = window.setInterval(() => setNow(new Date()), 1_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get(
      "servicePointId",
    );
    if (id && /^\d{1,10}$/.test(id)) setServicePointId(id);

    const onFullscreenChange = () =>
      setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/queue/service-points", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("โหลดจุดบริการไม่สำเร็จ");
        return res.json() as Promise<{ points: ServicePoint[] }>;
      })
      .then((result) => {
        if (!controller.signal.aborted && Array.isArray(result.points)) {
          setPoints(result.points);
        }
      })
      .catch(() => {
        // The queue panel reports connection problems separately.
      });
    return () => controller.abort();
  }, []);

  const loadQueue = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = ++pollRequestRef.current;
      try {
        const response = await fetch(
          `/api/queue/current?servicePointId=${encodeURIComponent(servicePointId)}`,
          { cache: "no-store", signal },
        );
        if (!response.ok) throw new Error("ไม่สามารถเชื่อมต่อข้อมูลคิวได้");
        const data = (await response.json()) as CurrentQueueResponse;
        if (signal?.aborted || requestId !== pollRequestRef.current) return;
        setQueue(data);
        setError(null);
        setLastSuccess(new Date());
      } catch (caught) {
        if (signal?.aborted || requestId !== pollRequestRef.current) return;
        setError(
          caught instanceof Error
            ? caught.message
            : "เกิดข้อผิดพลาดในการเชื่อมต่อ",
        );
      }
    },
    [servicePointId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadQueue(controller.signal);
    const timer = window.setInterval(
      () => void loadQueue(controller.signal),
      POLL_INTERVAL_MS,
    );
    return () => {
      controller.abort();
      ++pollRequestRef.current;
      window.clearInterval(timer);
    };
  }, [loadQueue]);

  function changePoint(id: string) {
    if (!/^\d{1,10}$/.test(id)) return;

    if (id === servicePointId) {
      setSettingsOpen(false);
      return;
    }

    ++pollRequestRef.current;

    // เปลี่ยนจุดบริการ
    setServicePointId(id);

    // ล้างข้อมูลคิวเดิมระหว่างรอคิวใหม่
    setQueue(null);
    setError(null);
    setLastSuccess(null);

    setSettingsOpen(false);

    // เปลี่ยน URL และจดจำจุดบริการผ่าน URL
    const url = new URL(window.location.href);

    url.searchParams.delete("servicePointIds");
    url.searchParams.set("servicePointId", id);

    window.history.replaceState(window.history.state, "", url.toString());
  }

  async function manualRefresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await loadQueue();
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // Fullscreen can be disabled by kiosk browser policies.
    }
  }

  const activePointName =
    queue?.servicePointName ||
    points.find((point) => point.id === servicePointId)?.name ||
    `จุดบริการ ${servicePointId}`;
  const current = queue?.current;
  const others = queue?.recent.slice(1) ?? [];
  const healthy = Boolean(queue) && !error;

  const { enableAudio, testAnnouncement, voiceError, audioReady } =
    useQueueAnnouncement({ current, servicePointId, soundOn });

  return (
    <div className="screen-shell">
      <QueueNavbar
        activePointName={activePointName}
        servicePointId={servicePointId}
        points={points}
        onChangePoint={changePoint}
        healthy={healthy}
        soundOn={soundOn}
        audioReady={audioReady}
        fullscreen={fullscreen}
        refreshing={refreshing}
        onRefresh={manualRefresh}
        onToggleSound={() => {
          if (!soundOn) {
            enableAudio();
            setSoundOn(true);
          } else if (!audioReady) {
            enableAudio();
          } else {
            setSoundOn(false);
          }
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onToggleFullscreen={toggleFullscreen}
      />

      {/* Only report actual voice failures; no banner for browser permission prompts. */}
      {voiceError &&
        !/อนุญาตเสียง|เปิดลำโพง|เปิดเสียงบน Navbar|ยังไม่ได้เปิดระบบเสียง|ระบบเสียงถูกระงับ|รอเปิดเสียง|กรุณาคลิกปุ่มลำโพง/.test(
          voiceError,
        ) && (
          <div
            role="alert"
            className="bg-red-50 px-5 py-2 text-sm font-semibold text-red-700"
          >
            ระบบเสียง: {voiceError}
          </div>
        )}

      <main
        className="
          relative isolate flex min-h-0 w-full min-w-0 flex-1
          flex-col gap-3 overflow-x-hidden
          bg-gradient-to-br from-[#eef6fb] via-[#f4f8fc] to-[#eaf7f5]
          p-3 sm:gap-4 sm:p-4
          xl:grid xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]
          xl:items-stretch xl:gap-4
          2xl:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]
        "
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-teal-200/20 blur-3xl"
        />

        <section
          aria-label="สื่อประชาสัมพันธ์สุขภาพ"
          className="flex min-h-[400px] min-w-0 flex-col gap-3 sm:min-h-[500px] xl:min-h-0 xl:h-full"
        >
          <div
            className="
              flex min-h-[56px] flex-wrap items-center justify-between gap-3
              rounded-2xl border border-white/70 bg-white/75 px-3 py-2.5
              shadow-[0_4px_20px_-12px_rgba(8,70,100,.22)]
              backdrop-blur-sm sm:px-4
            "
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="
                  flex h-10 w-10 shrink-0 items-center justify-center
                  rounded-xl bg-gradient-to-br from-[#d7f5ef] to-[#d8ecff]
                  text-[#087e91]
                "
              >
                <MonitorPlay size={21} strokeWidth={2.1} />
              </span>
              <div className="min-w-0">
                <h1 className="text-sm font-black leading-tight text-[#123653] sm:text-base 2xl:text-lg">
                  สาระสุขภาพและประชาสัมพันธ์
                </h1>
                <p className="mt-0.5 text-[10px] font-bold tracking-[.06em] text-slate-400 sm:text-xs">
                  HEALTH INFORMATION &amp; ANNOUNCEMENT
                </p>
              </div>
            </div>
            <div
              className="
                hidden shrink-0 items-center gap-2 rounded-full border
                border-teal-100 bg-teal-50 px-3 py-1.5
                text-[11px] font-bold text-teal-700 sm:inline-flex
              "
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inset-0 rounded-full bg-teal-400/50" />
                <span className="relative h-2 w-2 rounded-full bg-teal-500" />
              </span>
              บริการด้วยหัวใจ
            </div>
          </div>

          <div
            className="
              flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden
              rounded-[26px] shadow-[0_12px_35px_-18px_rgba(8,64,95,.4)]
              [&>section]:min-h-[360px] [&>section]:w-full
              [&>section]:flex-1 [&>section]:rounded-[26px]
              xl:[&>section]:min-h-0
            "
          >
            <WelcomeMedia servicePointId={servicePointId} />
          </div>
        </section>

        <section
          aria-label="ระบบแสดงคิวรับบริการ"
          className="flex min-h-0 min-w-0 flex-col xl:h-full [&>section]:min-h-0 [&>section]:w-full [&>section]:flex-1"
        >
          <QueuePanel
            servicePointId={servicePointId}
            current={current ?? null}
            others={others}
            queue={queue}
            error={error}
            refreshing={refreshing}
            lastSuccess={lastSuccess}
            manualRefresh={manualRefresh}
            queueTime={queueTime}
            bangkokTime={bangkokTime}
          />
        </section>
      </main>

      <QueueFooter
        now={now}
        bangkokDate={bangkokDate}
        bangkokTime={bangkokTime}
        message="บริการดี เชื่อถือได้ ภาคภูมิใจในองค์กร ยินดีต้อนรับสู่โรงพยาบาลยางตลาด"
      />

      {settingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061b2d]/70 p-4 backdrop-blur-md"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <section
            className="w-full max-w-[470px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-white p-6 shadow-2xl sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <span className="rounded-2xl bg-blue-100 p-3 text-blue-700">
                  <Settings2 size={24} />
                </span>
                <div>
                  <h2
                    id="settings-title"
                    className="text-xl font-extrabold text-slate-900"
                  >
                    ตั้งค่าหน้าจอคิว
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    เลือกจุดบริการและทดสอบระบบเสียง
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="ปิดการตั้งค่า"
                className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"
                onClick={() => setSettingsOpen(false)}
              >
                <X size={22} />
              </button>
            </div>

            <label
              htmlFor="service-point"
              className="mt-8 block text-sm font-bold text-slate-700"
            >
              จุดบริการ (Service Point)
            </label>
            <div className="relative mt-2">
              <select
                id="service-point"
                value={servicePointId}
                onChange={(event) => changePoint(event.target.value)}
                className="w-full appearance-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 pr-11 text-base font-bold text-slate-900 focus:border-blue-500"
              >
                {!points.some((item) => item.id === servicePointId) && (
                  <option value={servicePointId}>
                    จุดบริการ {servicePointId}
                  </option>
                )}
                {points.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} (ID {item.id})
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
                size={20}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-slate-50 p-4">
                <span className="block text-xs font-medium text-slate-500">
                  สถานะข้อมูล
                </span>
                <span
                  className={`mt-1 flex items-center gap-1.5 font-extrabold ${error ? "text-amber-700" : "text-teal-700"}`}
                >
                  {error ? <CircleAlert size={17} /> : <Check size={17} />}
                  {error ? "ขาดการเชื่อมต่อ" : "พร้อมใช้งาน"}
                </span>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <span className="block text-xs font-medium text-slate-500">
                  รีเฟรชอัตโนมัติ
                </span>
                <span className="mt-1 block font-extrabold text-slate-800">
                  ทุก 6 วินาที
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50/60 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {soundOn ? (
                    <Volume2
                      size={20}
                      className={
                        audioReady ? "text-emerald-600" : "text-amber-600"
                      }
                    />
                  ) : (
                    <VolumeX size={20} className="text-slate-500" />
                  )}
                  <span className="text-sm font-extrabold text-slate-800">
                    ระบบเสียงเรียกคิว
                  </span>
                </div>
                <span
                  className={`text-xs font-bold ${
                    !soundOn
                      ? "text-slate-500"
                      : audioReady
                        ? "text-emerald-700"
                        : "text-amber-700"
                  }`}
                >
                  {!soundOn
                    ? "ปิดเสียง"
                    : audioReady
                      ? "พร้อมประกาศ"
                      : "รอเปิดเสียง"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                ระบบเปิดเรียกคิวอัตโนมัติเป็นค่าเริ่มต้น
                หากยังไม่ได้ยินเสียงให้กดทดสอบด้านล่างหนึ่งครั้ง
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!soundOn) enableAudio();
                    setSoundOn((value) => !value);
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                >
                  {soundOn ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  {soundOn ? "ปิดเสียงอัตโนมัติ" : "เปิดเสียงอัตโนมัติ"}
                </button>
                <button
                  type="button"
                  onClick={testAnnouncement}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#0b5788] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#083f66]"
                >
                  <Volume2 size={18} />
                  ทดสอบเสียงประกาศ
                </button>
              </div>
              {voiceError &&
                !/อนุญาตเสียง|เปิดลำโพง|เปิดเสียงบน Navbar|ยังไม่ได้เปิดระบบเสียง|ระบบเสียงถูกระงับ|รอเปิดเสียง|กรุณาคลิกปุ่มลำโพง/.test(
                  voiceError,
                ) && (
                  <p
                    role="alert"
                    className="mt-3 text-xs font-semibold text-red-700"
                  >
                    {voiceError}
                  </p>
                )}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-500">
              เลือกจุดบริการที่จะแสดงบนจอ กดทดสอบเสียงเมื่อเริ่มใช้งาน
              และกดไอคอนเต็มหน้าจอสำหรับแสดงบนทีวี
            </p>
            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="mt-6 flex w-full items-center justify-center rounded-2xl bg-[#0b5788] py-3.5 font-bold text-white transition hover:bg-[#083f66]"
            >
              เสร็จสิ้น <ArrowUpRight className="ml-1" size={18} />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

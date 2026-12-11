"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type {
  EndpointConfig,
  ServicePointOption,
} from "@/components/queue/EndpointSelectorModal";
import {
  buildNaturalThaiQueuePhrase,
  buildThaiSpeechSegments,
} from "@/lib/thai-queue-speech";

export interface QueueAnnouncementItem {
  id?: string;
  queueNumber: string;
  servicePointId?: string;
  subPointId?: string;
  servicePointName: string;
  patientName?: string;
  audioUrl?: string;
  announcedAt?: string;
}

export type ConnectionStatus = "connected" | "reconnecting";

const STORAGE_KEY = "q_server_endpoint_config_v1";
const MAX_RAM_AUDIO_CACHE = 30;
const AUDIO_PLAY_TIMEOUT_MS = 12_000;
const NEXT_QUEUE_DELAY_MS = 300;
const POLL_INTERVAL_MS = 2_000;

const DEFAULT_CONFIG: EndpointConfig = {
  serverUrl: "",
  servicePointId: "ALL",
  servicePointName: "ทุกจุดบริการ (ทั้งหมด)",
};

export function buildThaiSpeechText(
  queueNumber: string,
  servicePointName: string,
): string {
  return buildNaturalThaiQueuePhrase(queueNumber, servicePointName);
}

function pickFirstString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = obj[key];
    if (val !== undefined && val !== null) {
      const str = String(val).trim();
      if (str && str !== "undefined" && str !== "null" && str !== "---") {
        return str;
      }
    }
  }
  return "";
}

function parseQueueRecord(
  raw: unknown,
  baseUrl: string,
): QueueAnnouncementItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;

  const queueNumber = pickFirstString(r, [
    "queueNumber",
    "queue_number",
    "queueNo",
    "queue_no",
    "queNo",
    "que_no",
    "qNo",
    "q_no",
    "qNumber",
    "q_number",
    "oqueue",
    "number",
    "queue",
    "vn",
  ]);

  if (!queueNumber) return null;

  const servicePointId = pickFirstString(r, [
    "servicePointId",
    "service_point_id",
    "pointId",
    "point_id",
    "spId",
    "sp_id",
    "id",
  ]);

  const subPointId = pickFirstString(r, [
    "subPointId",
    "sub_point_id",
    "roomId",
    "room_id",
    "channelId",
    "channel_id",
  ]);

  const servicePointName =
    pickFirstString(r, [
      "subPointName",
      "sub_point_name",
      "roomName",
      "room_name",
      "channelName",
      "channel_name",
      "servicePointName",
      "service_point_name",
      "pointName",
      "point_name",
      "servicePoint",
      "channel",
      "room",
    ]) || "ช่องบริการ";

  const thaiSpeechText = buildThaiSpeechText(queueNumber, servicePointName);

  // ส่งข้อความภาษาไทยที่จัดรูปแบบแล้วไปยัง API เสียงของเซิร์ฟเวอร์
  const params = new URLSearchParams({
    queue: queueNumber,
    servicePoint: servicePointName,
    text: thaiSpeechText,
    lang: "th-TH",
  });
  const audioUrl = `${baseUrl}/api/queue/voice?${params.toString()}`;

  const patientName = pickFirstString(r, [
    "patientName",
    "patient_name",
    "ptname",
    "fullName",
    "full_name",
  ]);

  const announcedAt = pickFirstString(r, [
    "announcedAt",
    "announced_at",
    "calledAt",
    "called_at",
    "updatedAt",
    "updated_at",
    "time",
  ]);

  return {
    id:
      pickFirstString(r, ["id", "queueId", "queue_id"]) ||
      `${queueNumber}-${servicePointName}`,
    queueNumber,
    servicePointId: servicePointId || undefined,
    subPointId: subPointId || undefined,
    servicePointName,
    patientName: patientName || undefined,
    audioUrl,
    announcedAt: announcedAt || undefined,
  };
}

export function useQueueAnnouncement() {
  const [endpointConfig, setEndpointConfig] =
    useState<EndpointConfig>(DEFAULT_CONFIG);
  const [servicePoints, setServicePoints] = useState<ServicePointOption[]>([]);
  const [currentQueue, setCurrentQueue] =
    useState<QueueAnnouncementItem | null>(null);
  const [recentQueues, setRecentQueues] = useState<QueueAnnouncementItem[]>([]);
  const [isAnnouncing, setIsAnnouncing] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("reconnecting");
  const [announcementText, setAnnouncementText] = useState<string>("");

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const initialAudioCache: Map<string, string> = new Map();
  const audioCacheRef = useRef(initialAudioCache);
  const initialQueueList: QueueAnnouncementItem[] = [];
  const announcementQueueRef = useRef(initialQueueList);
  const isPlayingRef = useRef(false);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnnouncedKeyRef = useRef<string>("");

  // เล่นเสียงกระดิ่งนำ "ติ๊ง-หน่อง" แบบเบาเครื่อง (Web Audio API) ก่อนพูดเรียกคิว
  const playChime = useCallback((): Promise<void> => {
    return new Promise((resolve) => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) {
          resolve();
          return;
        }
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") {
          ctx.resume().catch(() => {});
        }

        const now = ctx.currentTime;
        const notes = [659.25, 523.25]; // E5 -> C5 (เสียงกระดิ่งโรงพยาบาลนุ่มนวล)
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, now + idx * 0.22);

          gain.gain.setValueAtTime(0.001, now + idx * 0.22);
          gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.22 + 0.03);
          gain.gain.exponentialRampToValueAtTime(
            0.001,
            now + idx * 0.22 + 0.45,
          );

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.22);
          osc.stop(now + idx * 0.22 + 0.48);
        });

        setTimeout(resolve, 520);
      } catch {
        resolve();
      }
    });
  }, []);

  // 1. โหลดค่า Endpoint และจุดบริการเริ่มต้น
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const queryServer = params.get("server");
      const querySp = params.get("sp") ?? params.get("servicePoint");

      const savedRaw = localStorage.getItem(STORAGE_KEY);
      const saved: Partial<EndpointConfig> = savedRaw
        ? JSON.parse(savedRaw)
        : {};

      const resolvedSpId = querySp ?? saved.servicePointId ?? "ALL";
      const resolvedSpName =
        resolvedSpId === "ALL"
          ? "ทุกจุดบริการ (ทั้งหมด)"
          : saved.servicePointId === resolvedSpId && saved.servicePointName
            ? saved.servicePointName
            : `จุดบริการ ${resolvedSpId}`;

      setEndpointConfig({
        serverUrl: (queryServer ?? saved.serverUrl ?? "").replace(/\/+$/, ""),
        servicePointId: resolvedSpId,
        servicePointName: resolvedSpName,
      });
    } catch {
      // ignore
    }
  }, []);

  // 2. โหลดรายการจุดบริการ
  const fetchServicePoints = useCallback(async (targetBaseUrl: string) => {
    const cleanBase = targetBaseUrl.replace(/\/+$/, "");
    const collected = new Map<string, ServicePointOption>();

    const extractItems = (payload: unknown): unknown[] => {
      if (Array.isArray(payload)) return payload;
      if (!payload || typeof payload !== "object") return [];
      const obj = payload as Record<string, unknown>;
      const candidates = [
        obj.servicePoints,
        obj.service_points,
        obj.points,
        obj.channels,
        obj.items,
        obj.data,
        obj.queues,
        obj.others,
      ];
      for (const list of candidates) {
        if (Array.isArray(list)) return list;
      }
      return [];
    };

    try {
      const res = await fetch(`${cleanBase}/api/queue/service-points`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const payload = await res.json();
      const list = extractItems(payload);

      list.forEach((raw: unknown, index: number) => {
        if (!raw || typeof raw !== "object") return;
        const item = raw as Record<string, unknown>;
        const id = pickFirstString(item, [
          "servicePointId",
          "service_point_id",
          "id",
          "code",
        ]);
        const name = pickFirstString(item, [
          "servicePointName",
          "service_point_name",
          "name",
          "label",
          "title",
          "channel",
        ]);

        const finalId = id || name || String(index + 1);
        const finalName = name || (id ? `จุดบริการ ${id}` : "");
        if (finalName && !collected.has(finalId)) {
          collected.set(finalId, {
            id: finalId,
            name: finalName,
            code: item.code ? String(item.code) : undefined,
          });
        }
      });

      const normalizedList = Array.from(collected.values());
      setServicePoints(normalizedList);

      setEndpointConfig((prev) => {
        if (prev.servicePointId === "ALL") return prev;
        const matched = normalizedList.find(
          (sp) => sp.id === prev.servicePointId,
        );
        if (matched && matched.name !== prev.servicePointName) {
          return { ...prev, servicePointName: matched.name };
        }
        return prev;
      });
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    fetchServicePoints(endpointConfig.serverUrl);
  }, [endpointConfig.serverUrl, fetchServicePoints]);

  // 3. บันทึกค่าเมื่อเปลี่ยนจุดบริการหรือ Server Endpoint
  const updateEndpointConfig = useCallback((next: EndpointConfig) => {
    setEndpointConfig(next);
    setCurrentQueue(null);
    setRecentQueues([]);
    lastAnnouncedKeyRef.current = "";
    announcementQueueRef.current = [];

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      const url = new URL(window.location.href);
      if (next.serverUrl) url.searchParams.set("server", next.serverUrl);
      else url.searchParams.delete("server");

      if (next.servicePointId && next.servicePointId !== "ALL") {
        url.searchParams.set("sp", next.servicePointId);
      } else {
        url.searchParams.delete("sp");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore
    }
  }, []);

  // 4. ปลดล็อกระบบเสียง
  const unlockAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }

    audio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    audio
      .play()
      .then(() => setAudioUnlocked(true))
      .catch(() => setAudioUnlocked(false));
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    const cache = audioCacheRef.current;

    unlockAudio();

    // โหลดรายชื่อเสียงภาษาไทยล่วงหน้าสำหรับ Browser TTS
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.getVoices();
    }

    const handleUserGesture = () => unlockAudio();
    window.addEventListener("pointerdown", handleUserGesture, { once: true });
    window.addEventListener("keydown", handleUserGesture, { once: true });

    return () => {
      window.removeEventListener("pointerdown", handleUserGesture);
      window.removeEventListener("keydown", handleUserGesture);
      if (nextTimerRef.current) clearTimeout(nextTimerRef.current);
      audio.pause();
      audio.src = "";
      cache.forEach((objectUrl) => URL.revokeObjectURL(objectUrl));
      cache.clear();
    };
  }, [unlockAudio]);

  // 5. โหลดเสียงลง RAM Cache
  const prefetchAudioUrl = useCallback(
    async (audioUrl: string): Promise<string> => {
      const cached = audioCacheRef.current.get(audioUrl);
      if (cached) return cached;

      const res = await fetch(audioUrl, { cache: "force-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const contentType = res.headers.get("content-type") || "";
      if (
        !contentType.includes("audio") &&
        !contentType.includes("octet-stream")
      ) {
        throw new Error("Invalid audio response");
      }

      const blob = await res.blob();
      if (blob.size < 256) {
        throw new Error("Empty audio payload");
      }

      const objectUrl = URL.createObjectURL(blob);

      if (audioCacheRef.current.size >= MAX_RAM_AUDIO_CACHE) {
        const oldestKey = audioCacheRef.current.keys().next().value;
        if (oldestKey) {
          const oldestUrl = audioCacheRef.current.get(oldestKey);
          if (oldestUrl) URL.revokeObjectURL(oldestUrl);
          audioCacheRef.current.delete(oldestKey);
        }
      }

      audioCacheRef.current.set(audioUrl, objectUrl);
      return objectUrl;
    },
    [],
  );

  // 6. ระบบพูดภาษาไทยผ่าน Browser TTS (คัดเลือกเสียงภาษาไทย th-TH อัตโนมัติ)
  const speakWithThaiBrowserTTS = useCallback(
    async (item: QueueAnnouncementItem): Promise<void> => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return;
      }

      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const thaiVoice =
        voices.find(
          (v) =>
            v.lang.toLowerCase().includes("th") &&
            (v.name.includes("Premwadee") ||
              v.name.includes("Narisa") ||
              v.name.includes("Google")),
        ) ?? voices.find((v) => v.lang.toLowerCase().includes("th"));

      const segments = buildThaiSpeechSegments(
        item.queueNumber,
        item.servicePointName,
      );

      for (const segment of segments) {
        await new Promise<void>((resolve) => {
          try {
            const utterance = new SpeechSynthesisUtterance(segment.text);
            utterance.lang = "th-TH";
            utterance.rate = 0.9; // จังหวะนุ่มนวล ฟังชัดในห้องตรวจ
            utterance.pitch = 1.04;
            if (thaiVoice) {
              utterance.voice = thaiVoice;
            }

            let doneCalled = false;
            const done = () => {
              if (doneCalled) return;
              doneCalled = true;
              resolve();
            };

            utterance.onend = done;
            utterance.onerror = done;
            window.speechSynthesis.speak(utterance);
            setTimeout(done, 5_000);
          } catch {
            resolve();
          }
        });

        // เว้นจังหวะธรรมชาติระหว่างท่อนคำพูด
        if (segment.pauseAfterMs > 0) {
          await new Promise((r) => setTimeout(r, segment.pauseAfterMs));
        }
      }
    },
    [],
  );

  // 7. คิวเล่นเสียงทีละรายการ (กระดิ่งนำ -> เสียงพูดภาษาไทย)
  const processNextAnnouncement = useCallback(async () => {
    if (isPlayingRef.current || announcementQueueRef.current.length === 0) {
      return;
    }

    const item = announcementQueueRef.current.shift();
    if (!item) return;

    isPlayingRef.current = true;
    setIsAnnouncing(true);
    setCurrentQueue(item);

    try {
      // เล่นเสียงกระดิ่งนำก่อนเรียกคิว
      await playChime();

      const audio = audioRef.current;
      if (audio && item.audioUrl) {
        const localBlobUrl = await prefetchAudioUrl(item.audioUrl);
        audio.src = localBlobUrl;
        audio.currentTime = 0;

        await new Promise<void>((resolve, reject) => {
          let settled = false;
          let safetyTimer: ReturnType<typeof setTimeout>;

          const done = () => {
            if (settled) return;
            settled = true;
            clearTimeout(safetyTimer);
            audio.onended = null;
            audio.onerror = null;
            resolve();
          };

          const fail = () => {
            if (settled) return;
            settled = true;
            clearTimeout(safetyTimer);
            audio.onended = null;
            audio.onerror = null;
            reject(new Error("Audio playback failed"));
          };

          safetyTimer = setTimeout(done, AUDIO_PLAY_TIMEOUT_MS);
          audio.onended = done;
          audio.onerror = fail;
          audio.play().catch(fail);
        });
      } else {
        await speakWithThaiBrowserTTS(item);
      }
    } catch {
      // หากไฟล์เสียงจาก Server เล่นไม่ได้ ให้ใช้เสียงพูดภาษาไทยของเบราว์เซอร์ทันที
      await speakWithThaiBrowserTTS(item);
    } finally {
      isPlayingRef.current = false;
      setIsAnnouncing(false);
      if (announcementQueueRef.current.length > 0) {
        nextTimerRef.current = setTimeout(
          processNextAnnouncement,
          NEXT_QUEUE_DELAY_MS,
        );
      }
    }
  }, [playChime, prefetchAudioUrl, speakWithThaiBrowserTTS]);

  // 8. ดึงข้อมูลคิวจาก /api/queue/current ทุก 2 วินาที
  useEffect(() => {
    const base = endpointConfig.serverUrl;
    const spFilter = endpointConfig.servicePointId;
    let isCancelled = false;
    let isFirstLoad = true;
    let inFlight = false;

    const matchesServicePoint = (item: QueueAnnouncementItem) => {
      if (!spFilter || spFilter === "ALL") return true;
      if (item.servicePointId === spFilter || item.subPointId === spFilter) {
        return true;
      }
      if (
        endpointConfig.servicePointName &&
        item.servicePointName.includes(endpointConfig.servicePointName)
      ) {
        return true;
      }
      if (!item.servicePointId && !item.subPointId) {
        return true;
      }
      return false;
    };

    const pollQueue = async () => {
      if (inFlight || isCancelled) return;
      inFlight = true;

      try {
        const query =
          spFilter && spFilter !== "ALL"
            ? `?servicePoint=${encodeURIComponent(spFilter)}&servicePointId=${encodeURIComponent(spFilter)}&sp=${encodeURIComponent(spFilter)}`
            : "";

        let res = await fetch(`${base}/api/queue/current${query}`, {
          cache: "no-store",
        });

        if (!res.ok && query) {
          res = await fetch(`${base}/api/queue/current`, {
            cache: "no-store",
          });
        }

        if (!res.ok) {
          if (!isCancelled) setConnectionStatus("reconnecting");
          return;
        }

        if (!isCancelled) setConnectionStatus("connected");
        const payload = await res.json();

        const rawOthers =
          payload?.others ??
          payload?.recent ??
          payload?.history ??
          payload?.list ??
          (Array.isArray(payload?.data) ? payload.data.slice(1) : []);

        const parsedOthers: QueueAnnouncementItem[] = Array.isArray(rawOthers)
          ? rawOthers
              .map((o: unknown) => parseQueueRecord(o, base))
              .filter(
                (x: QueueAnnouncementItem | null): x is QueueAnnouncementItem =>
                  x !== null && matchesServicePoint(x),
              )
          : [];

        const rawCurrent =
          payload?.current ??
          payload?.queue ??
          (Array.isArray(payload?.data) ? payload.data[0] : payload?.data) ??
          (Array.isArray(payload) ? payload[0] : payload);

        let parsedCurrent = parseQueueRecord(rawCurrent, base);
        if (parsedCurrent && !matchesServicePoint(parsedCurrent)) {
          parsedCurrent = parsedOthers[0] ?? null;
        }

        if (isCancelled) return;

        if (parsedOthers.length > 0) {
          setRecentQueues(parsedOthers.slice(0, 6));
        }

        if (parsedCurrent) {
          setCurrentQueue(parsedCurrent);
          if (parsedOthers.length === 0) {
            setRecentQueues((prev) => [
              parsedCurrent!,
              ...prev
                .filter((q) => q.queueNumber !== parsedCurrent!.queueNumber)
                .slice(0, 5),
            ]);
          }

          const uniqueKey = `${parsedCurrent.queueNumber}|${parsedCurrent.servicePointName}|${parsedCurrent.announcedAt ?? ""}`;

          if (uniqueKey !== lastAnnouncedKeyRef.current) {
            lastAnnouncedKeyRef.current = uniqueKey;
            if (!isFirstLoad) {
              if (parsedCurrent.audioUrl) {
                prefetchAudioUrl(parsedCurrent.audioUrl).catch(() => {});
              }
              announcementQueueRef.current.push(parsedCurrent);
              processNextAnnouncement();
            }
          }
        }

        isFirstLoad = false;
      } catch {
        if (!isCancelled) setConnectionStatus("reconnecting");
      } finally {
        inFlight = false;
      }
    };

    pollQueue();
    const timer = setInterval(pollQueue, POLL_INTERVAL_MS);

    return () => {
      isCancelled = true;
      clearInterval(timer);
    };
  }, [
    endpointConfig.serverUrl,
    endpointConfig.servicePointId,
    endpointConfig.servicePointName,
    prefetchAudioUrl,
    processNextAnnouncement,
  ]);

  // 9. ดึงข้อความประกาศด้านล่าง
  useEffect(() => {
    const base = endpointConfig.serverUrl;
    const loadBanner = async () => {
      try {
        const res = await fetch(`${base}/api/queue/announcement`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const text =
          data?.text ??
          data?.message ??
          data?.announcement ??
          data?.title ??
          "";
        if (typeof text === "string" && text.trim()) {
          setAnnouncementText(text.trim());
        }
      } catch {
        // ignore
      }
    };
    loadBanner();
    const timer = setInterval(loadBanner, 60_000);
    return () => clearInterval(timer);
  }, [endpointConfig.serverUrl]);

  // เพิ่มฟังก์ชันทดสอบเสียงเรียกคิว (ใช้คิวปัจจุบันหรือคิวตัวอย่างตามจุดบริการที่เลือก)
  const testAnnouncementVoice = useCallback(() => {
    unlockAudio();

    const targetSpName =
      currentQueue?.servicePointName ||
      (endpointConfig.servicePointId !== "ALL"
        ? endpointConfig.servicePointName
        : "ห้องตรวจฉุกเฉิน");

    const sampleQueueNumber = currentQueue?.queueNumber || "121";
    const phrase = buildNaturalThaiQueuePhrase(sampleQueueNumber, targetSpName);
    const params = new URLSearchParams({
      queue: sampleQueueNumber,
      servicePoint: targetSpName,
      text: phrase,
      lang: "th-TH",
    });

    const testItem: QueueAnnouncementItem = {
      id: `test-${Date.now()}`,
      queueNumber: sampleQueueNumber,
      servicePointName: targetSpName,
      audioUrl: `${endpointConfig.serverUrl}/api/queue/voice?${params.toString()}`,
    };

    // ล้างคิวเสียงที่ค้างอยู่ (ถ้ามี) แล้วเล่นเสียงทดสอบทันที
    announcementQueueRef.current = [testItem];
    if (!isPlayingRef.current) {
      processNextAnnouncement();
    }
  }, [
    unlockAudio,
    currentQueue,
    endpointConfig.servicePointId,
    endpointConfig.servicePointName,
    endpointConfig.serverUrl,
    processNextAnnouncement,
  ]);

  return {
    endpointConfig,
    updateEndpointConfig,
    servicePoints,
    fetchServicePoints,
    currentQueue,
    recentQueues,
    isAnnouncing,
    audioUnlocked,
    unlockAudio,
    testAnnouncementVoice,
    connectionStatus,
    announcementText,
  };
}

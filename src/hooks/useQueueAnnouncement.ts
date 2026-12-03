"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type QueueItem = {
  queueNumber: string;
  roomName: string;
  calledAt: string;
};

type Props = {
  current: QueueItem | null | undefined;
  servicePointId: string | number;
  soundOn: boolean;
};

const QUEUE_PAUSE_MS = 180;
const BROADCAST_POLL_MS = 2_000;
const SILENT_WAV =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

const keyOf = (item: QueueItem) =>
  `${item.queueNumber}|${item.roomName}|${item.calledAt}`;

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "ไม่สามารถเล่นเสียงได้";

export default function useQueueAnnouncement({
  current,
  servicePointId,
  soundOn,
}: Props) {
  const pointId = String(servicePointId);
  const primaryAudioRef = useRef<HTMLAudioElement | null>(null);
  const preloadAudioRef = useRef<HTMLAudioElement | null>(null);
  const finishPlaybackRef = useRef<(() => void) | null>(null);
  const finishPauseRef = useRef<(() => void) | null>(null);
  const requestIdRef = useRef(0);
  const pointRef = useRef(pointId);
  const lastQueueKeyRef = useRef<string | null>(null);
  const lastBroadcastIdRef = useRef<string | null>(null);
  const broadcastInitializedRef = useRef(false);
  const pendingQueueRef = useRef<QueueItem | null>(null);
  const soundOnRef = useRef(soundOn);
  const playQueueRef = useRef<
    (item: QueueItem, test?: boolean) => Promise<void>
  >(async () => undefined);

  const [audioReady, setAudioReady] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  soundOnRef.current = soundOn;

  const getPrimaryAudio = useCallback((): HTMLAudioElement => {
    if (!primaryAudioRef.current) {
      const el = new Audio();
      el.preload = "auto";
      primaryAudioRef.current = el;
    }
    return primaryAudioRef.current;
  }, []);

  const stopAudio = useCallback(() => {
    requestIdRef.current += 1;

    const audio = primaryAudioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
    }

    const preload = preloadAudioRef.current;
    if (preload) {
      try {
        preload.pause();
        preload.src = "";
      } catch {
        /* ignore */
      }
      preloadAudioRef.current = null;
    }

    finishPlaybackRef.current?.();
    finishPauseRef.current?.();
  }, []);

  const playAudioUrl = useCallback(
    (url: string, id: number): Promise<void> =>
      new Promise((resolve, reject) => {
        if (id !== requestIdRef.current) {
          resolve();
          return;
        }

        const audio = getPrimaryAudio();
        audio.onended = null;
        audio.onerror = null;
        audio.src = url;
        audio.volume = 1.0;

        let done = false;
        const finish = (err?: unknown) => {
          if (done) return;
          done = true;
          audio.onended = null;
          audio.onerror = null;
          if (finishPlaybackRef.current === forceStop) {
            finishPlaybackRef.current = null;
          }
          if (err) reject(err);
          else resolve();
        };

        const forceStop = () => finish();
        finishPlaybackRef.current = forceStop;

        audio.onended = () => finish();
        audio.onerror = () =>
          finish(new Error("โหลดหรือเล่นไฟล์เสียงจากเซิร์ฟเวอร์ไม่สำเร็จ"));

        audio
          .play()
          .then(() => {
            setAudioReady(true);
            setVoiceError(null);
          })
          .catch((playErr: unknown) => {
            finish(playErr);
          });
      }),
    [getPrimaryAudio],
  );

  const pauseBetweenParts = useCallback(
    (id: number) =>
      new Promise<void>((resolve) => {
        if (id !== requestIdRef.current) {
          resolve();
          return;
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          if (timer !== undefined) clearTimeout(timer);
          if (finishPauseRef.current === finish) finishPauseRef.current = null;
          resolve();
        };
        finishPauseRef.current = finish;
        timer = setTimeout(finish, QUEUE_PAUSE_MS);
      }),
    [],
  );

  const playQueue = useCallback(
    async (item: QueueItem, test = false) => {
      if (!test && !soundOnRef.current) return;
      const number = item.queueNumber?.trim();
      if (!number || number === "—") return;

      stopAudio();
      const id = requestIdRef.current;

      const params = new URLSearchParams({
        servicePointId: pointId,
        queueNumber: number,
        calledAt: item.calledAt ?? "",
      });
      params.set("part", "number");
      const firstUrl = `/api/queue/voice?${params}`;
      params.set("part", "location");
      const secondUrl = `/api/queue/voice?${params}`;

      const preloader = new Audio(secondUrl);
      preloader.preload = "auto";
      preloadAudioRef.current = preloader;

      try {
        await playAudioUrl(firstUrl, id);
        if (id !== requestIdRef.current) return;
        await pauseBetweenParts(id);
        if (id !== requestIdRef.current) return;
        await playAudioUrl(secondUrl, id);

        if (id === requestIdRef.current) {
          pendingQueueRef.current = null;
          setAudioReady(true);
          setVoiceError(null);
        }
      } catch (error) {
        if (id !== requestIdRef.current) return;

        if (error instanceof DOMException && error.name === "NotAllowedError") {
          pendingQueueRef.current = item;
          setAudioReady(false);
          setVoiceError(
            "เบราว์เซอร์บล็อกเสียงอัตโนมัติ กรุณาคลิกหน้าจอ 1 ครั้ง",
          );
          return;
        }

        const message = messageOf(error);
        setVoiceError(message);
        if (test) window.alert(message);
      } finally {
        if (preloadAudioRef.current === preloader) {
          preloadAudioRef.current = null;
        }
      }
    },
    [pointId, stopAudio, playAudioUrl, pauseBetweenParts],
  );
  playQueueRef.current = playQueue;

  const enableAudio = useCallback(() => {
    const audio = getPrimaryAudio();
    audio.src = SILENT_WAV;
    void audio
      .play()
      .then(() => {
        setAudioReady(true);
        setVoiceError(null);
        const pending = pendingQueueRef.current;
        if (pending && soundOnRef.current) {
          pendingQueueRef.current = null;
          void playQueueRef.current(pending);
        }
      })
      .catch(() => {
        setAudioReady(false);
      });
  }, [getPrimaryAudio]);

  const testAnnouncement = useCallback(() => {
    if (!current) {
      window.alert("ยังไม่มีคิวปัจจุบันสำหรับทดสอบเสียง");
      return;
    }
    pendingQueueRef.current = null;
    void playQueueRef.current(current, true);
  }, [current]);

  const playBroadcast = useCallback(
    async (broadcastId: string) => {
      if (!soundOnRef.current) return;
      stopAudio();
      const id = requestIdRef.current;
      try {
        const params = new URLSearchParams({
          servicePointId: pointId,
          id: broadcastId,
        });
        await playAudioUrl(`/api/queue/announcement/audio?${params}`, id);
      } catch (error) {
        if (id === requestIdRef.current) {
          setVoiceError(messageOf(error));
        }
      }
    },
    [pointId, stopAudio, playAudioUrl],
  );

  // เล่นเสียงคิวทันทีทั้งตอนเปิด/รีเฟรชหน้าเว็บ และตอนมีคิวใหม่เข้ามา
  useEffect(() => {
    if (pointRef.current !== pointId) {
      pointRef.current = pointId;
      lastQueueKeyRef.current = null;
      lastBroadcastIdRef.current = null;
      broadcastInitializedRef.current = false;
      pendingQueueRef.current = null;
      stopAudio();
    }
    if (!current) return;
    const key = keyOf(current);
    if (lastQueueKeyRef.current === key) return;
    lastQueueKeyRef.current = key;
    if (soundOnRef.current) void playQueue(current);
  }, [
    current?.queueNumber,
    current?.roomName,
    current?.calledAt,
    pointId,
    playQueue,
    stopAudio,
  ]);

  useEffect(() => {
    const controller = new AbortController();
    let busy = false;
    const poll = async () => {
      if (busy || controller.signal.aborted) return;
      busy = true;
      try {
        const response = await fetch(
          `/api/queue/announcement?servicePointId=${encodeURIComponent(pointId)}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) return;
        const result = (await response.json()) as {
          announcement: { id: string } | null;
        };
        if (controller.signal.aborted) return;
        const broadcast = result.announcement;
        if (!broadcastInitializedRef.current) {
          broadcastInitializedRef.current = true;
          lastBroadcastIdRef.current = broadcast?.id ?? null;
          return;
        }
        if (!broadcast || broadcast.id === lastBroadcastIdRef.current) return;
        lastBroadcastIdRef.current = broadcast.id;
        if (soundOnRef.current) void playBroadcast(broadcast.id);
      } catch {
        /* ignore */
      } finally {
        busy = false;
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), BROADCAST_POLL_MS);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [pointId, playBroadcast]);

  useEffect(() => {
    if (!soundOn) {
      pendingQueueRef.current = null;
      stopAudio();
      setAudioReady(false);
      setVoiceError(null);
      return;
    }

    const onGesture = () => {
      if (!audioReady || pendingQueueRef.current) {
        enableAudio();
      }
    };

    document.addEventListener("pointerdown", onGesture, true);
    document.addEventListener("keydown", onGesture, true);
    return () => {
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
    };
  }, [soundOn, audioReady, enableAudio, stopAudio]);

  useEffect(() => () => stopAudio(), [stopAudio]);

  return { enableAudio, testAnnouncement, voiceError, audioReady };
}

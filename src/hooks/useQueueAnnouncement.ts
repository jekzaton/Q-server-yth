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

const QUEUE_PAUSE_MS = 200;
const BROADCAST_POLL_MS = 2_000;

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
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const finishPlaybackRef = useRef<(() => void) | null>(null);
  const finishPauseRef = useRef<(() => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);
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
  const [audioReady, setAudioReady] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  soundOnRef.current = soundOn;

  const stopAudio = useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;

    const source = sourceRef.current;
    sourceRef.current = null;
    if (source) {
      source.onended = null;
      try {
        source.stop();
      } catch {
        /* stopped */
      }
      try {
        source.disconnect();
      } catch {
        /* disconnected */
      }
    }
    finishPlaybackRef.current?.();
    finishPauseRef.current?.();
  }, []);

  // Creating the context here is safe, but Chrome may keep it suspended
  // until an actual user gesture (or an explicit browser policy) allows sound.
  const getContext = useCallback((): AudioContext => {
    if (typeof window === "undefined" || !window.AudioContext) {
      throw new Error("เบราว์เซอร์ไม่รองรับ Web Audio API");
    }
    let context = contextRef.current;
    if (!context || context.state === "closed") {
      context = new window.AudioContext();
      contextRef.current = context;
      const created = context;
      created.onstatechange = () => {
        if (contextRef.current !== created) return;
        const ready = created.state === "running";
        setAudioReady(ready);
        if (ready) setVoiceError(null);
      };
    }
    return context;
  }, []);

  // Do not await resume() on page load: autoplay-blocked resumes may never settle.
  const autoUnlockAudio = useCallback(() => {
    if (!soundOnRef.current) return;
    try {
      const context = getContext();
      if (context.state === "running") {
        setAudioReady(true);
        return;
      }
      void context
        .resume()
        .then(() => {
          if (contextRef.current === context && context.state === "running") {
            setAudioReady(true);
            setVoiceError(null);
            console.info("[QUEUE AUDIO] auto ready");
          }
        })
        .catch((error: unknown) => {
          console.info("[QUEUE AUDIO] autoplay restricted", error);
        });
    } catch (error) {
      console.warn("[QUEUE AUDIO] initialize", error);
    }
  }, [getContext]);

  // Call this synchronously from an actual button/pointer/keyboard gesture.
  const unlockAudio = useCallback(async (): Promise<AudioContext> => {
    const context = getContext();
    if (context.state !== "running") await context.resume();
    if (contextRef.current !== context || context.state !== "running") {
      setAudioReady(false);
      throw new Error("เบราว์เซอร์ยังไม่อนุญาตให้เล่นเสียง");
    }
    setAudioReady(true);
    setVoiceError(null);
    return context;
  }, [getContext]);

  const fetchAudio = useCallback(async (url: string, signal: AbortSignal) => {
    const response = await fetch(url, { cache: "no-store", signal });
    if (!response.ok) {
      const body: { error?: string } = await response.json().catch(() => ({}));
      throw new Error(
        body.error || `โหลดเสียงล้มเหลว (HTTP ${response.status})`,
      );
    }
    if (
      !(response.headers.get("content-type") || "")
        .toLowerCase()
        .startsWith("audio/")
    ) {
      throw new Error("API ไม่ได้ส่งไฟล์เสียงกลับมา");
    }
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength < 100) throw new Error("ไฟล์เสียงไม่สมบูรณ์");
    return bytes;
  }, []);

  const playBytes = useCallback(async (bytes: ArrayBuffer, id: number) => {
    const context = contextRef.current;
    if (!context || context.state !== "running") {
      setAudioReady(false);
      throw new Error("ระบบเสียงไม่พร้อม");
    }
    const buffer = await context.decodeAudioData(bytes);
    if (id !== requestIdRef.current) return;

    await new Promise<void>((resolve, reject) => {
      if (id !== requestIdRef.current) {
        resolve();
        return;
      }
      if (context.state !== "running") {
        setAudioReady(false);
        reject(new Error("AudioContext ถูกระงับ"));
        return;
      }
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.connect(context.destination);
      sourceRef.current = source;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        source.onended = null;
        if (sourceRef.current === source) sourceRef.current = null;
        if (finishPlaybackRef.current === finish)
          finishPlaybackRef.current = null;
        try {
          source.disconnect();
        } catch {
          /* disconnected */
        }
        resolve();
      };
      finishPlaybackRef.current = finish;
      source.onended = finish;
      try {
        source.start();
      } catch (error) {
        finish();
        reject(error);
      }
    });
  }, []);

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
      if (contextRef.current?.state !== "running") {
        if (!test) pendingQueueRef.current = item;
        setAudioReady(false);
        console.info("[QUEUE AUDIO] pending", number);
        return;
      }
      pendingQueueRef.current = null;
      const controller = new AbortController();
      abortRef.current = controller;
      const params = new URLSearchParams({
        servicePointId: pointId,
        queueNumber: number,
        calledAt: item.calledAt ?? "",
      });
      params.set("part", "number");
      const firstUrl = `/api/queue/voice?${params}`;
      params.set("part", "location");
      const secondUrl = `/api/queue/voice?${params}`;

      try {
        console.info("[QUEUE AUDIO] request", { pointId, number });
        const [first, second] = await Promise.all([
          fetchAudio(firstUrl, controller.signal),
          fetchAudio(secondUrl, controller.signal),
        ]);
        if (id !== requestIdRef.current) return;
        console.info("[QUEUE AUDIO] mp3 ready");
        await playBytes(first, id);
        if (id !== requestIdRef.current) return;
        await pauseBetweenParts(id);
        if (id !== requestIdRef.current) return;
        await playBytes(second, id);
        if (id === requestIdRef.current) {
          setVoiceError(null);
          console.info("[QUEUE AUDIO] announcement finished", number);
        }
      } catch (error) {
        if (id !== requestIdRef.current || controller.signal.aborted) return;
        const message = messageOf(error);
        console.warn("[QUEUE AUDIO]", message);
        setVoiceError(message);
        if (test) window.alert(message);
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [pointId, stopAudio, fetchAudio, playBytes, pauseBetweenParts],
  );
  playQueueRef.current = playQueue;

  const enableAudio = useCallback(() => {
    // Start resume immediately from the click before any awaits.
    void unlockAudio()
      .then(() => {
        const pending = pendingQueueRef.current;
        if (pending && soundOnRef.current) {
          pendingQueueRef.current = null;
          void playQueueRef.current(pending);
        }
      })
      .catch((error: unknown) => {
        setAudioReady(false);
        setVoiceError(messageOf(error));
      });
  }, [unlockAudio]);

  const testAnnouncement = useCallback(() => {
    if (!current) {
      window.alert("ยังไม่มีคิวปัจจุบันสำหรับทดสอบเสียง");
      return;
    }
    pendingQueueRef.current = null;
    void unlockAudio()
      .then(() => playQueueRef.current(current, true))
      .catch((error: unknown) => {
        const message = messageOf(error);
        setVoiceError(message);
        window.alert(message);
      });
  }, [current, unlockAudio]);

  const playBroadcast = useCallback(
    async (broadcastId: string, signal: AbortSignal) => {
      if (!soundOnRef.current) return;
      // Do not interrupt a queue with a broadcast if the browser is still locked.
      if (contextRef.current?.state !== "running") return;
      stopAudio();
      const id = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;
      const onAbort = () => controller.abort();
      signal.addEventListener("abort", onAbort, { once: true });
      try {
        const params = new URLSearchParams({
          servicePointId: pointId,
          id: broadcastId,
        });
        const bytes = await fetchAudio(
          `/api/queue/announcement/audio?${params}`,
          controller.signal,
        );
        if (id !== requestIdRef.current) return;
        await playBytes(bytes, id);
        if (id === requestIdRef.current) setVoiceError(null);
      } catch (error) {
        if (!controller.signal.aborted && id === requestIdRef.current) {
          console.warn("[QUEUE BROADCAST AUDIO]", error);
          setVoiceError(messageOf(error));
        }
      } finally {
        signal.removeEventListener("abort", onAbort);
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [pointId, stopAudio, fetchAudio, playBytes],
  );

  // Changing service point cancels the previous point's playback and baselines.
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
    if (lastQueueKeyRef.current === null) {
      lastQueueKeyRef.current = key;
      console.info("[QUEUE AUDIO] baseline", key);
      return;
    }
    if (lastQueueKeyRef.current === key) return;
    lastQueueKeyRef.current = key;
    console.info("[QUEUE AUDIO] new queue", key);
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
        if (soundOnRef.current)
          void playBroadcast(broadcast.id, controller.signal);
      } catch (error) {
        if (!controller.signal.aborted)
          console.warn("[QUEUE BROADCAST]", error);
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

  // Exactly ONE audio initialization/recovery effect.
  useEffect(() => {
    if (!soundOn) {
      pendingQueueRef.current = null;
      stopAudio();
      setAudioReady(false);
      setVoiceError(null);
      return;
    }

    // Works without a click only if Chrome already permits autoplay for this origin.
    autoUnlockAudio();

    const onGesture = () => {
      if (contextRef.current?.state !== "running") enableAudio();
    };
    const onVisible = () => {
      if (!document.hidden && contextRef.current?.state !== "running") {
        autoUnlockAudio();
      }
    };
    document.addEventListener("pointerdown", onGesture, true);
    document.addEventListener("keydown", onGesture, true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("pointerdown", onGesture, true);
      document.removeEventListener("keydown", onGesture, true);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [soundOn, autoUnlockAudio, enableAudio, stopAudio]);

  useEffect(
    () => () => {
      stopAudio();
      const context = contextRef.current;
      contextRef.current = null;
      if (context && context.state !== "closed") {
        context.onstatechange = null;
        void context.close().catch(() => undefined);
      }
    },
    [stopAudio],
  );

  return { enableAudio, testAnnouncement, voiceError, audioReady };
}

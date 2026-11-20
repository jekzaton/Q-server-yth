"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Volume2 } from "lucide-react";

export default function VoiceTester() {
  const [text, setText] = useState(
    "ขอเชิญหมายเลข 79 ที่จุดบริการ ห้องตรวจฉุกเฉิน ค่ะ",
  );
  const [loading, setLoading] = useState(false);
  const [servicePointId, setServicePointId] = useState("103");
  const [points, setPoints] = useState<{ id: string; name: string }[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState<string | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/queue/service-points", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((data: { points: { id: string; name: string }[] }) => {
        if (alive) setPoints(data.points ?? []);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  async function announceToDisplay() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/admin/queue-announce", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ servicePointId, text }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || `HTTP ${response.status}`);
      setNotice(
        `ส่งประกาศไปยังจุดบริการ ${servicePointId} แล้ว (จอที่เปิดเสียงจะเล่น)`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "ส่งประกาศไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  }

  async function testVoice() {
    if (loading) return;
    if (!text.trim() || text.length > 200) {
      setError("ข้อความต้องมีความยาว 1–200 ตัวอักษร");
      return;
    }
    // Unlock audio synchronously from a real click.
    if (!contextRef.current) contextRef.current = new AudioContext();
    void contextRef.current.resume();
    setError(null);
    setLoading(true);
    try {
      const response = await fetch("/api/admin/voice", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || `HTTP ${response.status}`);
      }
      const context = contextRef.current;
      if (!context || context.state !== "running")
        throw new Error("เบราว์เซอร์ยังไม่อนุญาตเล่นเสียง");
      const audio = await context.decodeAudioData(await response.arrayBuffer());
      if (sourceRef.current) {
        try {
          sourceRef.current.stop();
        } catch {
          /* already stopped */
        }
      }
      const source = context.createBufferSource();
      source.buffer = audio;
      source.connect(context.destination);
      sourceRef.current = source;
      source.start();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ไม่สามารถทดสอบเสียงได้");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-lg font-black text-sky-900">
        <Volume2 size={22} /> ทดลองเสียงประกาศคิวภาษาไทย
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        แก้ข้อความได้เองแล้วกดฟัง เสียงสร้างจาก Next.js
        ฝั่งเซิร์ฟเวอร์และเก็บไว้ใช้ซ้ำ
      </p>
      <label
        htmlFor="queue-voice-text"
        className="mt-4 block text-sm font-bold text-slate-700"
      >
        ข้อความที่จะประกาศ
      </label>
      <textarea
        id="queue-voice-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={200}
        rows={3}
        className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-500"
      />
      <label
        htmlFor="voice-service-point"
        className="mt-3 block text-sm font-bold text-slate-700"
      >
        ส่งประกาศไปยังจุดบริการ
      </label>
      <select
        id="voice-service-point"
        className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2"
        value={servicePointId}
        onChange={(e) => setServicePointId(e.target.value)}
      >
        {!points.some((p) => p.id === servicePointId) && (
          <option value={servicePointId}>จุดบริการ {servicePointId}</option>
        )}
        {points.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} (ID {p.id})
          </option>
        ))}
      </select>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-2 text-sm text-emerald-700">
          {notice}
        </p>
      )}
      <button
        type="button"
        onClick={() => void testVoice()}
        disabled={loading || !text.trim()}
        className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-700 to-teal-600 px-5 py-3 font-bold text-white disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle className="animate-spin" size={20} />
        ) : (
          <Volume2 size={20} />
        )}
        {loading ? "กำลังสร้างเสียง..." : "สร้างเสียงและทดลองฟัง"}
      </button>
      <button
        type="button"
        onClick={() => void announceToDisplay()}
        disabled={loading || !text.trim() || !servicePointId}
        className="ml-2 mt-3 inline-flex items-center gap-2 rounded-xl border border-teal-600 bg-teal-50 px-5 py-3 font-bold text-teal-800 disabled:opacity-60"
      >
        ส่งเสียงเรียกไปยังจอที่เลือก
      </button>
    </section>
  );
}

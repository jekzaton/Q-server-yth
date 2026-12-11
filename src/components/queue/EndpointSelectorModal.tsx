"use client";

import React, { useState, useEffect } from "react";
import {
  Server,
  MapPin,
  CheckCircle2,
  XCircle,
  RefreshCw,
  X,
  Wifi,
} from "lucide-react";

export interface ServicePointOption {
  id: string;
  name: string;
  code?: string;
}

export interface EndpointConfig {
  serverUrl: string; // ค่าว่าง "" หมายถึงใช้ Server เดียวกับหน้าเว็บ (Same-Origin)
  servicePointId: string; // "ALL" หรือ ID ของจุดบริการ
  servicePointName: string;
}

interface EndpointSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: EndpointConfig;
  servicePoints: ServicePointOption[];
  onSave: (nextConfig: EndpointConfig) => void;
  onRefreshServicePoints: (targetServerUrl: string) => Promise<void>;
}

export default function EndpointSelectorModal({
  isOpen,
  onClose,
  config,
  servicePoints,
  onSave,
  onRefreshServicePoints,
}: EndpointSelectorModalProps) {
  const [serverUrl, setServerUrl] = useState(config.serverUrl);
  const [selectedSpId, setSelectedSpId] = useState(config.servicePointId);
  const [testState, setTestState] = useState<
    "idle" | "testing" | "success" | "error"
  >("idle");
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [testMessage, setTestMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      setServerUrl(config.serverUrl);
      setSelectedSpId(config.servicePointId);
      setTestState("idle");
      setTestMessage("");
    }
  }, [isOpen, config]);

  if (!isOpen) return null;

  const normalizeBaseUrl = (raw: string) => raw.trim().replace(/\/+$/, "");

  const handleTestConnection = async () => {
    const cleanBase = normalizeBaseUrl(serverUrl);
    setTestState("testing");
    setTestMessage("");
    const start = performance.now();

    try {
      const res = await fetch(`${cleanBase}/api/queue/service-points`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setTestState("success");
      setTestMessage(`เชื่อมต่อสำเร็จ (${elapsed} ms)`);
      await onRefreshServicePoints(cleanBase);
    } catch (err) {
      setTestState("error");
      setLatencyMs(null);
      setTestMessage(
        err instanceof Error
          ? `ไม่สามารถเชื่อมต่อได้: ${err.message}`
          : "ไม่สามารถเชื่อมต่อ Server Endpoint นี้ได้",
      );
    }
  };

  const handleApply = () => {
    const cleanBase = normalizeBaseUrl(serverUrl);
    const matchedSp = servicePoints.find((sp) => sp.id === selectedSpId);
    onSave({
      serverUrl: cleanBase,
      servicePointId: selectedSpId,
      servicePointName:
        selectedSpId === "ALL"
          ? "ทุกจุดบริการ (ทั้งหมด)"
          : matchedSp?.name || config.servicePointName || "จุดบริการที่เลือก",
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="endpoint-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-white/15 shadow-2xl overflow-hidden text-slate-100">
        {/* ส่วนหัว Modal */}
        <div className="px-6 py-4 bg-slate-950/90 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center">
              <Server className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2
                id="endpoint-modal-title"
                className="text-base font-bold text-white"
              >
                ตั้งค่า Server Endpoint และจุดบริการ
              </h2>
              <p className="text-xs text-slate-400">
                เลือกเครื่องแม่ข่ายและห้องตรวจที่ต้องการแสดงผลบนหน้าจอนี้
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* เนื้อหา */}
        <div className="p-6 space-y-5">
          {/* 1. เลือก Server Endpoint */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Wifi className="w-4 h-4 text-teal-400" />
              <span>Server Endpoint URL</span>
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                value={serverUrl}
                onChange={(e) => setServerUrl(e.target.value)}
                placeholder="เว้นว่างสำหรับ Local Server หรือระบุ http://192.168.1.x:3000"
                className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testState === "testing"}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-semibold text-teal-200 inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    testState === "testing" ? "animate-spin" : ""
                  }`}
                />
                <span>ทดสอบ</span>
              </button>
            </div>

            {/* ปุ่มลัดเลือก Local / Same-Origin */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setServerUrl("")}
                className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                  serverUrl === ""
                    ? "bg-teal-500/20 border-teal-400/40 text-teal-200"
                    : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                Local Server (เครื่องนี้)
              </button>
              {typeof window !== "undefined" && (
                <button
                  type="button"
                  onClick={() => setServerUrl(window.location.origin)}
                  className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                    serverUrl === window.location.origin
                      ? "bg-teal-500/20 border-teal-400/40 text-teal-200"
                      : "bg-white/5 border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  {window.location.origin}
                </button>
              )}
            </div>

            {testState !== "idle" && testMessage && (
              <div
                className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg ${
                  testState === "success"
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                    : testState === "error"
                      ? "bg-rose-500/15 text-rose-300 border border-rose-400/30"
                      : "bg-slate-800 text-slate-300"
                }`}
              >
                {testState === "success" && (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                {testState === "error" && (
                  <XCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{testMessage}</span>
                {latencyMs !== null && (
                  <span className="ml-auto font-mono text-[11px] opacity-80">
                    {latencyMs}ms
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 2. เลือกจุดบริการ / ห้องตรวจ */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-teal-400" />
                <span>เลือกจุดบริการ / ช่องบริการที่แสดงผล</span>
              </label>
              <span className="text-xs text-slate-400">
                พบ {servicePoints.length} จุดบริการ
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
              {/* ตัวเลือกแสดงทั้งหมด */}
              <button
                type="button"
                onClick={() => setSelectedSpId("ALL")}
                className={`text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                  selectedSpId === "ALL"
                    ? "bg-teal-500/20 border-teal-400 text-white"
                    : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25"
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">
                    ทุกจุดบริการ (ทั้งหมด)
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">
                    แสดงรวมทุกห้องตรวจ / ช่องบริการ
                  </div>
                </div>
                {selectedSpId === "ALL" && (
                  <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                )}
              </button>

              {/* รายการจุดบริการจาก API */}
              {servicePoints.map((sp) => {
                const active = selectedSpId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setSelectedSpId(sp.id)}
                    className={`text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-2 ${
                      active
                        ? "bg-teal-500/20 border-teal-400 text-white"
                        : "bg-slate-950/70 border-white/10 text-slate-300 hover:border-white/25"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">
                        {sp.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        รหัสจุดบริการ: {sp.code || sp.id}
                      </div>
                    </div>
                    {active && (
                      <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ส่วนท้าย Modal */}
        <div className="px-6 py-4 bg-slate-950/90 border-t border-white/10 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            ยกเลิก
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="px-5 py-2 rounded-xl text-sm font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors"
          >
            บันทึกและเชื่อมต่อ
          </button>
        </div>
      </div>
    </div>
  );
}

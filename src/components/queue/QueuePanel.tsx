"use client";

import React, { useMemo } from "react";
import { CircleAlert } from "lucide-react";

import CurrentQueueCard from "./CurrentQueueCard";
import RecentQueueList from "./RecentQueueList";

import type { QueuePanelProps } from "@/types/queueType";
import type { QueueAnnouncementItem } from "@/hooks/useQueueAnnouncement";

function normalizeQueueItem(raw: unknown): QueueAnnouncementItem | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;

  const queueNumber = String(
    record.queueNumber ??
      record.queue_number ??
      record.number ??
      record.vn ??
      "",
  ).trim();

  if (!queueNumber) return null;

  const servicePointName = String(
    record.servicePointName ??
      record.service_point_name ??
      record.servicePoint ??
      record.channel ??
      record.room ??
      "ช่องบริการ",
  ).trim();

  const patientNameRaw =
    record.patientName ?? record.patient_name ?? record.ptname;

  return {
    id: record.id ? String(record.id) : undefined,
    queueNumber,
    servicePointName,
    patientName: patientNameRaw ? String(patientNameRaw) : undefined,
  };
}

export default function QueuePanel({
  current,
  others,
  error,
}: QueuePanelProps) {
  const normalizedCurrent = useMemo(
    () => normalizeQueueItem(current),
    [current],
  );

  const normalizedRecent = useMemo(() => {
    if (!Array.isArray(others)) return [];
    return others
      .map(normalizeQueueItem)
      .filter((item): item is QueueAnnouncementItem => item !== null)
      .slice(0, 4);
  }, [others]);

  return (
    <section
      aria-label="ระบบแสดงคิวรับบริการ"
      className="flex h-full min-h-0 min-w-0 flex-col gap-4"
    >
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-amber-400/30 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-200 shrink-0"
        >
          <CircleAlert size={20} className="mt-0.5 shrink-0 text-amber-300" />
          <span>{error} — ระบบจะลองเชื่อมต่อใหม่อัตโนมัติทุก 6 วินาที</span>
        </div>
      )}

      <div className="flex-[1.15] min-h-0">
        <CurrentQueueCard queue={normalizedCurrent} isAnnouncing={false} />
      </div>

      <div className="flex-1 min-h-0">
        <RecentQueueList queues={normalizedRecent} />
      </div>
    </section>
  );
}

"use client";

import {
  ArrowDown,
  ArrowUp,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Film,
  Globe2,
  Monitor,
  Pencil,
  Trash2,
} from "lucide-react";
import type { MediaSlide } from "@/lib/media/model";
import { getTargets, type Editor, type PointOption } from "./types";

interface MediaCardProps {
  item: MediaSlide;
  index: number;
  totalCount: number;
  mediaRevision: number;
  servicePoints: PointOption[];
  working: boolean;
  onReorder: (item: MediaSlide, direction: -1 | 1) => void;
  onUpdate: (item: MediaSlide, changes: Partial<Editor>) => void;
  onEdit: (item: MediaSlide) => void;
  onRemove: (item: MediaSlide) => void;
}

export function MediaCard({
  item,
  index,
  totalCount,
  mediaRevision,
  servicePoints,
  working,
  onReorder,
  onUpdate,
  onEdit,
  onRemove,
}: MediaCardProps) {
  const targets = getTargets(item);
  const resolvedSrc = item.src
    ? `${item.src}${item.src.includes("?") ? "&" : "?"}rev=${mediaRevision}`
    : "";

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-lg">
      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-[#073a5e] to-teal-900">
        {item.type === "image" && resolvedSrc ? (
          <img
            key={`${item.id}-${item.src}-${mediaRevision}`}
            src={resolvedSrc}
            alt={item.title[0] || "สื่อประชาสัมพันธ์"}
            loading="lazy"
            className={`h-full w-full transition-transform duration-300 group-hover:scale-[1.02] ${
              item.fit === "cover" ? "object-cover" : "object-contain"
            }`}
          />
        ) : item.type === "video" && resolvedSrc ? (
          <video
            key={`${item.id}-${item.src}-${mediaRevision}`}
            src={resolvedSrc}
            preload="metadata"
            muted
            playsInline
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center px-6 text-center text-white/90">
            <FileText size={36} className="mb-2 text-teal-300" />
            <p className="line-clamp-2 text-sm font-bold leading-snug">
              {item.title.join(" ")}
            </p>
          </div>
        )}

        {item.type === "video" && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-slate-950/60 text-white shadow-lg">
              <Film size={22} />
            </span>
          </span>
        )}

        <span
          className={`absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold shadow-sm ${
            item.enabled
              ? "bg-emerald-500 text-white"
              : "bg-slate-900/85 text-slate-200"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              item.enabled ? "bg-white animate-pulse" : "bg-slate-400"
            }`}
          />
          {item.enabled ? "เผยแพร่อยู่" : "ปิดการแสดง"}
        </span>

        <span className="absolute right-3 top-3 rounded-full border border-white/15 bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold tracking-wider text-white">
          {item.type === "image"
            ? "IMAGE"
            : item.type === "video"
              ? "VIDEO"
              : "INFO"}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between space-y-4 p-4 sm:p-5">
        <div className="space-y-2.5">
          <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800">
            {targets.length === 0 ? (
              <>
                <Globe2 size={14} className="shrink-0 text-teal-600" />
                <span className="truncate">แสดงทุกจุดบริการ</span>
              </>
            ) : (
              <>
                <Monitor size={14} className="shrink-0 text-sky-600" />
                <span className="truncate">
                  เฉพาะ{" "}
                  {targets
                    .map(
                      (id) =>
                        servicePoints.find((p) => p.id === id)?.name ??
                        `ID ${id}`,
                    )
                    .join(", ")}
                </span>
              </>
            )}
          </div>

          <div>
            <p className="text-xs font-bold text-teal-700">{item.category}</p>
            <h2 className="mt-1 line-clamp-2 text-base font-black leading-snug text-slate-900 sm:text-lg">
              {item.title.join(" ")}
            </h2>
            <p className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-500 sm:text-sm">
              {item.detail || "ไม่มีรายละเอียดเพิ่มเติม"}
            </p>
          </div>
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            <span>ลำดับแสดงที่ {index + 1}</span>
            <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
              <Clock size={13} />
              {item.type === "video"
                ? "เล่นจนจบคลิป"
                : `${item.durationMs / 1000} วินาที`}
            </span>
          </div>

          <div className="flex items-center gap-1.5 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={working || index === 0}
              onClick={() => onReorder(item, -1)}
              title="เลื่อนขึ้น"
              aria-label="เลื่อนขึ้น"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ArrowUp size={16} />
            </button>
            <button
              type="button"
              disabled={working || index === totalCount - 1}
              onClick={() => onReorder(item, 1)}
              title="เลื่อนลง"
              aria-label="เลื่อนลง"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ArrowDown size={16} />
            </button>
            <button
              type="button"
              disabled={working}
              onClick={() => onUpdate(item, { enabled: !item.enabled })}
              title={item.enabled ? "ปิดการแสดง" : "เปิดการแสดง"}
              aria-label={item.enabled ? "ปิดการแสดง" : "เปิดการแสดง"}
              className={`flex h-9 w-9 items-center justify-center rounded-xl border transition disabled:opacity-40 ${
                item.enabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              {item.enabled ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>

            <div className="flex-1" />

            <button
              type="button"
              disabled={working}
              onClick={() => onEdit(item)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50/70 px-3 text-xs font-bold text-sky-700 transition hover:bg-sky-100 disabled:opacity-40"
            >
              <Pencil size={14} />
              <span>แก้ไข</span>
            </button>
            <button
              type="button"
              disabled={working}
              onClick={() => onRemove(item)}
              title="ลบสื่อ"
              aria-label="ลบสื่อ"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

"use client";

import { Search, ListFilter, RotateCcw, Plus, X } from "lucide-react";
import type { MediaKind, MediaSlide } from "@/lib/media/model";
import type { PointOption, StatusFilter } from "./types";

interface MediaFilterToolbarProps {
  items: MediaSlide[];
  visibleCount: number;
  filter: "all" | MediaKind;
  onFilterChange: (value: "all" | MediaKind) => void;
  mediaSearch: string;
  onMediaSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
  targetFilter: string;
  onTargetFilterChange: (value: string) => void;
  servicePoints: PointOption[];
  onResetFilters: () => void;
  onCreateNew: () => void;
}

export function MediaFilterToolbar({
  items,
  visibleCount,
  filter,
  onFilterChange,
  mediaSearch,
  onMediaSearchChange,
  statusFilter,
  onStatusFilterChange,
  targetFilter,
  onTargetFilterChange,
  servicePoints,
  onResetFilters,
  onCreateNew,
}: MediaFilterToolbarProps) {
  const hasActiveFilters =
    Boolean(mediaSearch.trim()) ||
    filter !== "all" ||
    statusFilter !== "all" ||
    targetFilter !== "all";

  const tabs: Array<{ key: "all" | MediaKind; label: string; count: number }> =
    [
      { key: "all", label: "ทั้งหมด", count: items.length },
      {
        key: "image",
        label: "รูปภาพ",
        count: items.filter((i) => i.type === "image").length,
      },
      {
        key: "video",
        label: "วิดีโอ",
        count: items.filter((i) => i.type === "video").length,
      },
      {
        key: "info",
        label: "ข้อความ",
        count: items.filter((i) => i.type === "info").length,
      },
    ];

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100/90 p-1">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onFilterChange(tab.key)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  active
                    ? "bg-white text-sky-800 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                    active
                      ? "bg-sky-100 text-sky-800"
                      : "bg-slate-200/80 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#064e7a] to-[#0b8c84] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-sky-900/15 transition hover:brightness-110"
        >
          <Plus size={18} />
          <span>เพิ่มสื่อใหม่</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search
            size={17}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={mediaSearch}
            onChange={(e) => onMediaSearchChange(e.target.value)}
            placeholder="ค้นหาชื่อสื่อ, หมวดหมู่ หรือชื่อไฟล์..."
            aria-label="ค้นหาสื่อ"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-9 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
          />
          {mediaSearch && (
            <button
              type="button"
              onClick={() => onMediaSearchChange("")}
              aria-label="ล้างคำค้นหา"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="md:col-span-3">
          <select
            aria-label="กรองสถานะ"
            value={statusFilter}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as StatusFilter)
            }
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
          >
            <option value="all">สถานะ: ทั้งหมด</option>
            <option value="enabled">กำลังเผยแพร่เท่านั้น</option>
            <option value="disabled">ปิดการแสดงเท่านั้น</option>
          </select>
        </div>

        <div className="md:col-span-4">
          <select
            aria-label="กรองจุดบริการ"
            value={targetFilter}
            onChange={(e) => onTargetFilterChange(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10"
          >
            <option value="all">จุดบริการ: แสดงทั้งหมด</option>
            <option value="global">เฉพาะสื่อที่แสดงทุกจอ</option>
            {servicePoints.map((point) => (
              <option key={point.id} value={point.id}>
                {point.name} (ID {point.id})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <ListFilter size={14} className="text-sky-600" />
          แสดง {visibleCount.toLocaleString("th-TH")} จาก{" "}
          {items.length.toLocaleString("th-TH")} รายการ
        </span>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2.5 py-1 font-bold text-sky-700 transition hover:bg-sky-100"
          >
            <RotateCcw size={13} />
            <span>ล้างตัวกรองทั้งหมด</span>
          </button>
        )}
      </div>
    </section>
  );
}

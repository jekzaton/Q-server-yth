"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Clock,
  CloudUpload,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  Film,
  Globe2,
  ListFilter,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import type { MediaKind, MediaSlide } from "@/lib/media/model";
import VoiceTester from "@/components/admin/VoiceTester";
import AdminHeader from "./AdminHeader";

// ============================================================================
// Types, Constants & Helpers
// ============================================================================

type PointOption = {
  id: string;
  name: string;
};

type DisplayScope = "all" | "selected";
type StatusFilter = "all" | "enabled" | "disabled";

type Editor = {
  id?: string;
  kind: MediaKind;
  category: string;
  eyebrow: string;
  title1: string;
  title2: string;
  detail: string;
  notes: string;
  durationSeconds: number;
  sortOrder: number;
  enabled: boolean;
  fit: "cover" | "contain";
  displayScope: DisplayScope;
  servicePointIds: string[];
};

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024;

function getTargets(item: MediaSlide): string[] {
  return Array.isArray(item.servicePointIds)
    ? item.servicePointIds.map(String)
    : [];
}

function validateSelectedMedia(selected: File, kind: MediaKind): string | null {
  if (kind === "info") return "สื่อข้อความไม่ต้องอัปโหลดไฟล์";
  if (selected.size === 0) return "ไม่สามารถอัปโหลดไฟล์ว่างได้";
  const limit = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (selected.size > limit) {
    return kind === "video"
      ? "วิดีโอมีขนาดเกิน 1 GB กรุณาเลือกไฟล์ใหม่"
      : "รูปภาพมีขนาดเกิน 15 MB กรุณาเลือกไฟล์ใหม่";
  }
  return null;
}

const createFreshEditor = (order = 0): Editor => ({
  kind: "image",
  category: "ประชาสัมพันธ์สุขภาพ",
  eyebrow: "HEALTH EDUCATION",
  title1: "",
  title2: "",
  detail: "",
  notes: "",
  durationSeconds: 12,
  sortOrder: order,
  enabled: true,
  fit: "contain",
  displayScope: "all",
  servicePointIds: [],
});

const createEditorFromItem = (item: MediaSlide): Editor => {
  const targets = getTargets(item);
  return {
    id: item.id,
    kind: item.type,
    category: item.category,
    eyebrow: item.eyebrow,
    title1: item.title[0] ?? "",
    title2: item.title[1] ?? "",
    detail: item.detail,
    notes: item.notes.join("\n"),
    durationSeconds: item.durationMs / 1000,
    sortOrder: item.sortOrder,
    enabled: item.enabled,
    fit: item.fit,
    displayScope: targets.length > 0 ? "selected" : "all",
    servicePointIds: targets,
  };
};

function buildMediaPayload(editor: Editor) {
  return {
    kind: editor.kind,
    category: editor.category,
    eyebrow: editor.eyebrow,
    title1: editor.title1,
    title2: editor.title2,
    detail: editor.detail,
    notes: editor.notes
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3),
    durationMs: Math.round(editor.durationSeconds * 1000),
    sortOrder: editor.sortOrder,
    enabled: editor.enabled,
    fit: editor.fit,
    servicePointIds:
      editor.displayScope === "all" ? [] : editor.servicePointIds,
  };
}

class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...init,
    });
  } catch {
    throw new ApiError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", 0);
  }

  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : `HTTP ${res.status}`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

function notifyMediaChanged() {
  window.dispatchEvent(new Event("yth-media-updated"));
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("yth-media-updated");
      channel.postMessage({ type: "media-changed" });
      channel.close();
    }
  } catch (error) {
    console.warn("[MEDIA ADMIN] notification unavailable", error);
  }
}

function extractPointOptions(payload: unknown): PointOption[] {
  const rawList = Array.isArray(payload)
    ? payload
    : payload && typeof payload === "object"
      ? ((payload as Record<string, unknown>).points ??
        (payload as Record<string, unknown>).servicePoints ??
        (payload as Record<string, unknown>).service_points ??
        (payload as Record<string, unknown>).data ??
        [])
      : [];

  if (!Array.isArray(rawList)) return [];

  return rawList
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const id = String(obj.id ?? obj.code ?? "").trim();
      const name = String(obj.name ?? obj.label ?? obj.title ?? "").trim();
      if (!id || !name) return null;
      return { id, name };
    })
    .filter((p): p is PointOption => p !== null);
}

// ============================================================================
// Sub-Component 1: AdminLoginScreen
// ============================================================================

function AdminLoginScreen({
  password,
  onPasswordChange,
  onSubmit,
  working,
  error,
}: {
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  working: boolean;
  error: string;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-[#06385c] to-teal-900 px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-teal-400/15 blur-3xl"
      />

      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl sm:p-10"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 p-1.5 shadow-sm">
            {!logoError ? (
              <img
                src="/images/lghos.png"
                alt="โลโก้โรงพยาบาลยางตลาด"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <ShieldCheck size={30} className="text-sky-700" />
            )}
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-teal-700">
              YANGTALAD HOSPITAL
            </span>
            <p className="mt-1 text-xs font-medium text-slate-500">
              ระบบจัดการสื่อหน้าจอเรียกคิว OPD
            </p>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-900">
          เข้าสู่ระบบผู้ดูแลสื่อ
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          จัดการรูปภาพ วิดีโอประชาสัมพันธ์ และทดสอบเสียงเรียกคิว
        </p>

        <div className="mt-7">
          <label
            htmlFor="adminPass"
            className="flex items-center gap-1.5 text-sm font-bold text-slate-700"
          >
            <LockKeyhole size={15} className="text-sky-700" />
            รหัสผ่านผู้ดูแลระบบ
          </label>
          <div className="relative mt-2">
            <input
              id="adminPass"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="กรอกรหัสผ่านผู้ดูแลระบบ"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-4 pr-11 text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={working}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#064e7a] to-[#0b8c84] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {working ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              <span>กำลังตรวจสอบสิทธิ์...</span>
            </>
          ) : (
            <span>เข้าสู่ระบบจัดการสื่อ</span>
          )}
        </button>
      </form>
    </main>
  );
}

// ============================================================================
// Sub-Component 2: MediaStatsBar
// ============================================================================

function MediaStatsBar({ items }: { items: MediaSlide[] }) {
  const enabledCount = items.filter((x) => x.enabled).length;
  const imageCount = items.filter((x) => x.type === "image").length;
  const videoCount = items.filter((x) => x.type === "video").length;

  const stats = [
    {
      label: "รายการทั้งหมด",
      sub: "สื่อในคลังระบบ",
      value: items.length,
      icon: Clapperboard,
      iconBg: "bg-sky-50 text-sky-700 border-sky-100",
      accent: "from-sky-600 to-cyan-500",
    },
    {
      label: "กำลังเผยแพร่",
      sub: "เปิดแสดงบนจอคิว",
      value: enabledCount,
      icon: Eye,
      iconBg: "bg-emerald-50 text-emerald-700 border-emerald-100",
      accent: "from-emerald-600 to-teal-500",
    },
    {
      label: "รูปภาพ",
      sub: "โปสเตอร์ / อินโฟกราฟิก",
      value: imageCount,
      icon: FileImage,
      iconBg: "bg-indigo-50 text-indigo-700 border-indigo-100",
      accent: "from-indigo-600 to-sky-500",
    },
    {
      label: "วิดีโอ",
      sub: "คลิปประชาสัมพันธ์",
      value: videoCount,
      icon: Film,
      iconBg: "bg-amber-50 text-amber-700 border-amber-100",
      accent: "from-amber-500 to-orange-500",
    },
  ];

  return (
    <section
      aria-label="สรุปจำนวนสื่อประชาสัมพันธ์"
      className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div
            className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${stat.accent} opacity-80`}
          />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-700">{stat.label}</p>
              <p className="mt-0.5 text-xs text-slate-400">{stat.sub}</p>
            </div>
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${stat.iconBg}`}
            >
              <stat.icon size={20} />
            </span>
          </div>
          <p className="mt-4 text-3xl font-black tracking-tight text-slate-900 tabular-nums">
            {stat.value.toLocaleString("th-TH")}
          </p>
        </div>
      ))}
    </section>
  );
}

// ============================================================================
// Sub-Component 3: MediaFilterToolbar
// ============================================================================

function MediaFilterToolbar({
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
}: {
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
}) {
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

// ============================================================================
// Sub-Component 4: MediaCard
// ============================================================================

function MediaCard({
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
}: {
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
}) {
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

// ============================================================================
// Sub-Component 5: MediaEditorModal
// ============================================================================

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const LABEL_CLASS = "block text-xs font-extrabold tracking-wide text-slate-700";

function MediaEditorModal({
  editor,
  onChange,
  onClose,
  onSubmit,
  file,
  onFileChange,
  replaceFile,
  onReplaceFileChange,
  localPreview,
  servicePoints,
  servicePointsLoading,
  servicePointError,
  pointSearch,
  onPointSearchChange,
  working,
  error,
  onClearError,
  onSetError,
}: {
  editor: Editor;
  onChange: (next: Editor) => void;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  file: File | null;
  onFileChange: (file: File | null) => void;
  replaceFile: File | null;
  onReplaceFileChange: (file: File | null) => void;
  localPreview: string | null;
  servicePoints: PointOption[];
  servicePointsLoading: boolean;
  servicePointError: string;
  pointSearch: string;
  onPointSearchChange: (value: string) => void;
  working: boolean;
  error: string;
  onClearError: () => void;
  onSetError: (msg: string) => void;
}) {
  const activeFile = editor.id ? replaceFile : file;

  const kindOptions: Array<{
    value: MediaKind;
    label: string;
    icon: typeof FileImage;
  }> = [
    { value: "image", label: "รูปภาพ", icon: FileImage },
    { value: "video", label: "วิดีโอ", icon: Film },
    { value: "info", label: "ข้อความสไลด์", icon: FileText },
  ];

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editor.id ? "แก้ไขสื่อ" : "เพิ่มสื่อใหม่"}
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between bg-gradient-to-r from-[#06436e] via-[#06678c] to-[#008f89] px-5 py-4 text-white sm:px-7">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-teal-100">
              MEDIA MANAGEMENT
            </p>
            <h2 className="mt-0.5 text-lg font-black sm:text-xl">
              {editor.id
                ? "แก้ไขสื่อประชาสัมพันธ์"
                : "เพิ่มสื่อประชาสัมพันธ์ใหม่"}
            </h2>
          </div>
          <button
            type="button"
            disabled={working}
            onClick={onClose}
            className="rounded-xl bg-white/15 p-2 text-white transition hover:bg-white/25 disabled:opacity-50"
            aria-label="ปิดหน้าต่าง"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="overflow-y-auto px-5 py-6 sm:px-7">
          <div className="space-y-6">
            <div>
              <span className={LABEL_CLASS}>ประเภทสื่อประชาสัมพันธ์</span>
              <div className="mt-2 grid grid-cols-3 gap-2.5">
                {kindOptions.map((opt) => {
                  const selected = editor.kind === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={Boolean(editor.id)}
                      onClick={() => onChange({ ...editor, kind: opt.value })}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-xs font-bold transition sm:text-sm ${
                        selected
                          ? "border-sky-600 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      } disabled:cursor-not-allowed disabled:opacity-65`}
                    >
                      <opt.icon
                        size={17}
                        className={selected ? "text-sky-700" : "text-slate-400"}
                      />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={LABEL_CLASS}>
                หมวดหมู่สื่อ
                <input
                  required
                  maxLength={150}
                  className={INPUT_CLASS}
                  value={editor.category}
                  onChange={(e) =>
                    onChange({ ...editor, category: e.target.value })
                  }
                />
              </label>

              <label className={LABEL_CLASS}>
                ข้อความส่วนบน (Eyebrow)
                <input
                  maxLength={150}
                  className={INPUT_CLASS}
                  value={editor.eyebrow}
                  onChange={(e) =>
                    onChange({ ...editor, eyebrow: e.target.value })
                  }
                />
              </label>

              <label className={LABEL_CLASS}>
                หัวข้อบรรทัดแรก *
                <input
                  required
                  maxLength={255}
                  placeholder="เช่น ขั้นตอนการเข้ารับบริการผู้ป่วยนอก"
                  className={INPUT_CLASS}
                  value={editor.title1}
                  onChange={(e) =>
                    onChange({ ...editor, title1: e.target.value })
                  }
                />
              </label>

              <label className={LABEL_CLASS}>
                หัวข้อบรรทัดที่สอง
                <input
                  maxLength={255}
                  placeholder="ข้อความเสริม (ถ้ามี)"
                  className={INPUT_CLASS}
                  value={editor.title2}
                  onChange={(e) =>
                    onChange({ ...editor, title2: e.target.value })
                  }
                />
              </label>

              <label className={`${LABEL_CLASS} sm:col-span-2`}>
                รายละเอียดเพิ่มเติม
                <textarea
                  rows={2}
                  maxLength={3000}
                  className={`${INPUT_CLASS} resize-y`}
                  value={editor.detail}
                  onChange={(e) =>
                    onChange({ ...editor, detail: e.target.value })
                  }
                />
              </label>

              <label className={`${LABEL_CLASS} sm:col-span-2`}>
                ข้อความแนะนำ (ไม่เกิน 3 บรรทัด เขียนบรรทัดละหนึ่งรายการ)
                <textarea
                  rows={2}
                  className={`${INPUT_CLASS} resize-y`}
                  value={editor.notes}
                  onChange={(e) =>
                    onChange({ ...editor, notes: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
                <Monitor size={18} className="text-sky-700" />
                <span>จุดบริการที่ต้องการแสดงสื่อนี้</span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                เลือกแสดงทุกหน้าจอ หรือเจาะจงเฉพาะห้องตรวจ / จุดบริการที่ต้องการ
              </p>

              <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-bold transition ${
                    editor.displayScope === "all"
                      ? "border-sky-600 bg-white text-sky-900 shadow-sm ring-2 ring-sky-500/15"
                      : "border-slate-200 bg-white/70 text-slate-600 hover:bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="mediaDisplayScope"
                    checked={editor.displayScope === "all"}
                    onChange={() =>
                      onChange({
                        ...editor,
                        displayScope: "all",
                        servicePointIds: [],
                      })
                    }
                    className="h-4 w-4 accent-sky-700"
                  />
                  <Globe2 size={18} className="text-teal-600" />
                  <span>แสดงทุกจุดบริการ</span>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-bold transition ${
                    editor.displayScope === "selected"
                      ? "border-sky-600 bg-white text-sky-900 shadow-sm ring-2 ring-sky-500/15"
                      : "border-slate-200 bg-white/70 text-slate-600 hover:bg-white"
                  }`}
                >
                  <input
                    type="radio"
                    name="mediaDisplayScope"
                    checked={editor.displayScope === "selected"}
                    onChange={() =>
                      onChange({ ...editor, displayScope: "selected" })
                    }
                    className="h-4 w-4 accent-sky-700"
                  />
                  <Monitor size={18} className="text-sky-700" />
                  <span>เลือกเฉพาะจุดบริการ</span>
                </label>
              </div>

              {editor.displayScope === "selected" && (
                <div className="mt-3.5 rounded-xl border border-sky-100 bg-white p-3.5 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-800">
                      เลือกแล้ว {editor.servicePointIds.length} จุดบริการ
                    </span>
                    <div className="flex gap-3">
                      <button
                        type="button"
                        disabled={servicePoints.length === 0}
                        onClick={() =>
                          onChange({
                            ...editor,
                            servicePointIds: servicePoints.map((p) => p.id),
                          })
                        }
                        className="text-xs font-bold text-sky-700 hover:underline disabled:opacity-40"
                      >
                        เลือกทั้งหมด
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({ ...editor, servicePointIds: [] })
                        }
                        className="text-xs font-bold text-slate-500 hover:underline"
                      >
                        ล้างที่เลือก
                      </button>
                    </div>
                  </div>

                  <div className="relative mt-2.5">
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      value={pointSearch}
                      onChange={(e) => onPointSearchChange(e.target.value)}
                      placeholder="ค้นหาชื่อหรือรหัสจุดบริการ..."
                      aria-label="ค้นหาจุดบริการ"
                      className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500"
                    />
                  </div>

                  {servicePointsLoading ? (
                    <p className="mt-3 text-xs text-slate-500">
                      กำลังโหลดรายชื่อจุดบริการ...
                    </p>
                  ) : servicePoints.length === 0 ? (
                    <p className="mt-3 text-xs font-medium text-amber-700">
                      ไม่พบรายชื่อจุดบริการ กรุณาตรวจสอบ API
                      /api/queue/service-points
                    </p>
                  ) : (
                    <div className="mt-2.5 grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                      {servicePoints
                        .filter((point) =>
                          `${point.id} ${point.name}`
                            .toLocaleLowerCase()
                            .includes(pointSearch.trim().toLocaleLowerCase()),
                        )
                        .map((point) => {
                          const checked = editor.servicePointIds.includes(
                            point.id,
                          );
                          return (
                            <label
                              key={point.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                                checked
                                  ? "border-sky-300 bg-sky-50 text-sky-950"
                                  : "border-slate-100 text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [
                                        ...new Set([
                                          ...editor.servicePointIds,
                                          point.id,
                                        ]),
                                      ]
                                    : editor.servicePointIds.filter(
                                        (id) => id !== point.id,
                                      );
                                  onChange({
                                    ...editor,
                                    servicePointIds: next,
                                  });
                                  onClearError();
                                }}
                                className="h-4 w-4 accent-sky-700"
                              />
                              <span className="min-w-0 break-words">
                                {point.name}{" "}
                                <span className="text-slate-400">
                                  #{point.id}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  )}

                  {editor.servicePointIds.length === 0 && (
                    <p className="mt-2.5 text-xs font-semibold text-amber-700">
                      กรุณาเลือกอย่างน้อย 1 จุดบริการก่อนบันทึก
                    </p>
                  )}
                </div>
              )}

              {servicePointError && (
                <p className="mt-2 text-xs text-amber-700">
                  โหลดจุดบริการไม่สำเร็จ: {servicePointError}
                </p>
              )}
            </div>

            {editor.kind !== "info" && (
              <div>
                <span className={LABEL_CLASS}>
                  {editor.id
                    ? "เปลี่ยนไฟล์สื่อ (ไม่บังคับ)"
                    : "อัปโหลดไฟล์สื่อ *"}
                </span>
                <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/50 p-5 text-center transition hover:border-sky-400 hover:bg-sky-50">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-sky-600 shadow-sm">
                    <CloudUpload size={24} />
                  </span>
                  <span className="mt-2.5 text-sm font-bold text-slate-800">
                    คลิกเพื่อเลือกไฟล์
                    {editor.kind === "image" ? "รูปภาพ" : "วิดีโอ"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500">
                    {editor.kind === "image"
                      ? "รองรับ JPG, PNG, WebP ขนาดไม่เกิน 15 MB"
                      : "รองรับ MP4, WebM ขนาดไม่เกิน 1 GB"}
                  </span>

                  <input
                    type="file"
                    accept={
                      editor.kind === "image"
                        ? "image/jpeg,image/png,image/webp"
                        : "video/mp4,video/webm"
                    }
                    disabled={working}
                    onChange={(e) => {
                      const selected = e.target.files?.[0] ?? null;
                      if (!selected) {
                        if (editor.id) onReplaceFileChange(null);
                        else onFileChange(null);
                        return;
                      }
                      const validationError = validateSelectedMedia(
                        selected,
                        editor.kind,
                      );
                      if (validationError) {
                        onSetError(validationError);
                        e.target.value = "";
                        if (editor.id) onReplaceFileChange(null);
                        else onFileChange(null);
                        return;
                      }
                      onClearError();
                      if (editor.id) onReplaceFileChange(selected);
                      else onFileChange(selected);
                    }}
                    className="sr-only"
                  />
                </label>

                {localPreview && (
                  <div className="mt-3 aspect-video max-h-56 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-inner">
                    {editor.kind === "image" ? (
                      <img
                        src={localPreview}
                        alt="ตัวอย่างรูปภาพก่อนบันทึก"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <video
                        src={localPreview}
                        controls
                        preload="metadata"
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                )}

                {activeFile && (
                  <p className="mt-2 break-all text-xs font-semibold text-teal-700">
                    ไฟล์ที่เลือก: {activeFile.name} ·{" "}
                    {(activeFile.size / (1024 * 1024)).toFixed(1)} MB
                  </p>
                )}

                {working && activeFile && (
                  <p
                    role="status"
                    className="mt-2 text-xs font-semibold text-sky-700"
                  >
                    กำลังอัปโหลดไฟล์ไปยังเซิร์ฟเวอร์ กรุณาอย่าปิดหน้าต่าง...
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className={LABEL_CLASS}>
                เวลาแสดงสไลด์ (วินาที)
                <input
                  type="number"
                  min={3}
                  max={300}
                  step={1}
                  disabled={editor.kind === "video"}
                  className={INPUT_CLASS}
                  value={editor.durationSeconds}
                  onChange={(e) =>
                    onChange({
                      ...editor,
                      durationSeconds: Number(e.target.value),
                    })
                  }
                />
              </label>

              <label className={LABEL_CLASS}>
                ลำดับการแสดงผล
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  className={INPUT_CLASS}
                  value={editor.sortOrder}
                  onChange={(e) =>
                    onChange({
                      ...editor,
                      sortOrder: Number(e.target.value),
                    })
                  }
                />
              </label>

              {editor.kind !== "info" && (
                <label className={LABEL_CLASS}>
                  สัดส่วนภาพ / วิดีโอ
                  <select
                    className={INPUT_CLASS}
                    value={editor.fit}
                    onChange={(e) =>
                      onChange({
                        ...editor,
                        fit: e.target.value as Editor["fit"],
                      })
                    }
                  >
                    <option value="contain">เต็มภาพ ไม่ตัดขอบ (แนะนำ)</option>
                    <option value="cover">เต็มกรอบ อาจตัดขอบบางส่วน</option>
                  </select>
                </label>
              )}

              <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-emerald-600"
                  checked={editor.enabled}
                  onChange={(e) =>
                    onChange({ ...editor, enabled: e.target.checked })
                  }
                />
                <span>เปิดเผยแพร่บนจอเรียกคิวทันที</span>
              </label>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700"
            >
              {error}
            </p>
          )}

          <div className="sticky bottom-0 -mx-5 mt-6 flex justify-end gap-3 border-t border-slate-100 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-7 sm:px-7">
            <button
              type="button"
              disabled={working}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={
                working ||
                (editor.displayScope === "selected" &&
                  editor.servicePointIds.length === 0)
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#064e7a] to-[#0b8c84] px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-sky-900/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {working ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Save size={18} />
              )}
              <span>{working ? "กำลังบันทึก..." : "บันทึกข้อมูล"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// Main Component: MediaAdmin
// ============================================================================

export default function MediaAdmin() {
  const [items, setItems] = useState<MediaSlide[]>([]);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | MediaKind>("all");
  const [mediaRevision, setMediaRevision] = useState(0);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [servicePoints, setServicePoints] = useState<PointOption[]>([]);
  const [servicePointError, setServicePointError] = useState("");
  const [pointSearch, setPointSearch] = useState("");
  const [mediaSearch, setMediaSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [targetFilter, setTargetFilter] = useState("all");
  const [servicePointsLoading, setServicePointsLoading] = useState(true);

  useEffect(() => {
    const selected = editor?.id ? replaceFile : file;
    if (!selected || editor?.kind === "info") {
      setLocalPreview(null);
      return;
    }
    const url = URL.createObjectURL(selected);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, replaceFile, editor?.id, editor?.kind]);

  const reload = useCallback(async (): Promise<boolean> => {
    try {
      const data = await apiRequest<{ items: MediaSlide[] }>(
        "/api/admin/media",
      );
      if (!Array.isArray(data.items)) {
        throw new Error("รูปแบบข้อมูลสื่อไม่ถูกต้อง");
      }
      setItems(data.items);
      setMediaRevision((v) => v + 1);
      setAuthenticated(true);
      setError("");
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setItems([]);
        setError("");
      } else {
        setAuthenticated((previous) => previous ?? false);
        setError(err instanceof Error ? err.message : "โหลดข้อมูลไม่สำเร็จ");
      }
      return false;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const controller = new AbortController();
    setServicePointsLoading(true);
    void fetch("/api/queue/service-points", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("โหลดรายชื่อจุดบริการไม่สำเร็จ");
        return (await response.json()) as unknown;
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setServicePoints(extractPointOptions(result));
        setServicePointError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setServicePointError(
          err instanceof Error ? err.message : "โหลดจุดบริการไม่สำเร็จ",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setServicePointsLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (working) return;
    if (!password.trim()) {
      setError("กรุณากรอกรหัสผ่าน");
      return;
    }

    setWorking(true);
    setError("");
    setNotice("");
    try {
      const data = await apiRequest<{ ok: boolean }>("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (data.ok !== true) {
        throw new Error("เซิร์ฟเวอร์ไม่ยืนยันการเข้าสู่ระบบ");
      }
      const loaded = await reload();
      if (loaded) {
        setPassword("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  async function handleLogout() {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await apiRequest("/api/admin/logout", { method: "POST" });
      setAuthenticated(false);
      setItems([]);
      setEditor(null);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ออกจากระบบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  function openNewEditor() {
    setEditor(
      createFreshEditor(
        items.length ? Math.max(...items.map((x) => x.sortOrder)) + 10 : 10,
      ),
    );
    setFile(null);
    setReplaceFile(null);
    setPointSearch("");
    setError("");
    setNotice("");
  }

  function openEditEditor(item: MediaSlide) {
    setEditor(createEditorFromItem(item));
    setFile(null);
    setReplaceFile(null);
    setPointSearch("");
    setError("");
    setNotice("");
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editor || working) return;

    if (!editor.id && editor.kind !== "info" && !file) {
      setError("กรุณาเลือกไฟล์รูปภาพหรือวิดีโอ");
      return;
    }
    if (editor.displayScope === "selected") {
      if (servicePointsLoading || servicePointError) {
        setError("ยังโหลดข้อมูลจุดบริการไม่สำเร็จ กรุณาตรวจสอบแล้วลองใหม่");
        return;
      }
      if (editor.servicePointIds.length === 0) {
        setError("กรุณาเลือกอย่างน้อย 1 จุดบริการ หรือเปลี่ยนเป็นแสดงทุกจุด");
        return;
      }
      const validIds = new Set(servicePoints.map((point) => point.id));
      if (editor.servicePointIds.some((id) => !validIds.has(id))) {
        setError("มีรหัสจุดบริการที่ไม่อยู่ในรายการ กรุณาตรวจสอบใหม่");
        return;
      }
    }

    const selectedUpload = editor.id ? replaceFile : file;
    if (selectedUpload) {
      const validationError = validateSelectedMedia(
        selectedUpload,
        editor.kind,
      );
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setWorking(true);
    setError("");
    setNotice("");
    try {
      const value = buildMediaPayload(editor);
      const replacedMediaId = editor.id && replaceFile ? editor.id : null;
      const oldSource = replacedMediaId
        ? items.find((item) => item.id === replacedMediaId)?.src
        : undefined;

      if (editor.id) {
        await apiRequest(`/api/admin/media/${editor.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });

        if (replaceFile) {
          const fd = new FormData();
          fd.set("file", replaceFile);
          const result = await apiRequest<{ ok: boolean; changed?: boolean }>(
            `/api/admin/media/${editor.id}/file`,
            { method: "POST", body: fd },
          );
          if (result.ok !== true || result.changed === false) {
            throw new Error("เซิร์ฟเวอร์ยังไม่ได้ยืนยันการเปลี่ยนไฟล์");
          }
        }
      } else {
        const fd = new FormData();
        Object.entries(value).forEach(([key, val]) =>
          fd.set(
            key,
            typeof val === "object" ? JSON.stringify(val) : String(val),
          ),
        );
        if (file) fd.set("file", file);
        await apiRequest("/api/admin/media", { method: "POST", body: fd });
      }

      notifyMediaChanged();
      const refreshed = await reload();
      if (!refreshed) {
        throw new Error(
          "บันทึกสำเร็จ แต่ยังโหลดรายการสื่อล่าสุดไม่ได้ กรุณารีเฟรชหน้าเว็บ",
        );
      }

      if (replacedMediaId) {
        const latest = await apiRequest<{ items: MediaSlide[] }>(
          "/api/admin/media",
        );
        const newSource = latest.items.find(
          (item) => item.id === replacedMediaId,
        )?.src;
        if (!newSource || newSource === oldSource) {
          setError(
            "อัปโหลดแล้ว แต่ URL สื่อยังไม่เปลี่ยน กรุณาตรวจฐานข้อมูล file_name และ API รายการสื่อ",
          );
          return;
        }
      }

      setEditor(null);
      setFile(null);
      setReplaceFile(null);
      setNotice(
        replacedMediaId
          ? "เปลี่ยนไฟล์สำเร็จและอัปเดตตัวอย่างสื่อแล้ว"
          : "บันทึกข้อมูลเรียบร้อยแล้ว",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  async function handleUpdate(item: MediaSlide, changes: Partial<Editor>) {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await apiRequest(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildMediaPayload({ ...createEditorFromItem(item), ...changes }),
        ),
      });
      notifyMediaChanged();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "แก้ไขไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  async function handleReorder(item: MediaSlide, direction: -1 | 1) {
    const i = items.findIndex((x) => x.id === item.id);
    const target = items[i + direction];
    if (!target || working) return;

    setWorking(true);
    setError("");
    try {
      const a = createEditorFromItem(item);
      const b = createEditorFromItem(target);
      const temporaryOrder =
        Math.max(0, ...items.map((x) => x.sortOrder)) + 100;

      await apiRequest(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildMediaPayload({ ...a, sortOrder: temporaryOrder }),
        ),
      });
      await apiRequest(`/api/admin/media/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildMediaPayload({ ...b, sortOrder: a.sortOrder }),
        ),
      });
      await apiRequest(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildMediaPayload({ ...a, sortOrder: b.sortOrder }),
        ),
      });

      notifyMediaChanged();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เปลี่ยนลำดับไม่สำเร็จ");
      await reload();
    } finally {
      setWorking(false);
    }
  }

  async function handleRemove(item: MediaSlide) {
    if (
      !window.confirm(
        `ต้องการลบ "${item.title[0]}" และไฟล์สื่อออกจากระบบหรือไม่?`,
      )
    ) {
      return;
    }
    setWorking(true);
    setError("");
    try {
      await apiRequest(`/api/admin/media/${item.id}`, { method: "DELETE" });
      notifyMediaChanged();
      setNotice("ลบสื่อเรียบร้อยแล้ว");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ลบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  const visibleItems = items.filter((item) => {
    if (filter !== "all" && item.type !== filter) return false;
    if (statusFilter === "enabled" && !item.enabled) return false;
    if (statusFilter === "disabled" && item.enabled) return false;

    const ids = getTargets(item);
    if (targetFilter === "global" && ids.length > 0) return false;
    if (
      targetFilter !== "all" &&
      targetFilter !== "global" &&
      ids.length > 0 &&
      !ids.includes(targetFilter)
    ) {
      return false;
    }

    const query = mediaSearch.trim().toLocaleLowerCase();
    return (
      !query ||
      [
        item.title.join(" "),
        item.category,
        item.detail,
        item.eyebrow,
        item.originalName ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query)
    );
  });

  if (authenticated === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-3 bg-slate-50 text-slate-600">
        <LoaderCircle className="animate-spin text-sky-700" />
        <span className="font-semibold">กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...</span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AdminLoginScreen
        password={password}
        onPasswordChange={setPassword}
        onSubmit={handleLogin}
        working={working}
        error={error}
      />
    );
  }

  return (
    <main className="min-h-dvh bg-[#f1f5f9] text-slate-800">
      <AdminHeader
        working={working}
        onReload={reload}
        onLogout={handleLogout}
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-8">
        <MediaStatsBar items={items} />

        <VoiceTester />

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-semibold text-rose-700 shadow-sm"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-700 shadow-sm"
          >
            <Check size={18} className="shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <MediaFilterToolbar
          items={items}
          visibleCount={visibleItems.length}
          filter={filter}
          onFilterChange={setFilter}
          mediaSearch={mediaSearch}
          onMediaSearchChange={setMediaSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          targetFilter={targetFilter}
          onTargetFilterChange={setTargetFilter}
          servicePoints={servicePoints}
          onResetFilters={() => {
            setMediaSearch("");
            setFilter("all");
            setStatusFilter("all");
            setTargetFilter("all");
          }}
          onCreateNew={openNewEditor}
        />

        {visibleItems.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-300/90 bg-white px-6 py-20 text-center text-slate-500">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <CloudUpload size={32} />
            </div>
            <p className="mt-4 text-base font-bold text-slate-700">
              {items.length
                ? "ไม่พบสื่อที่ตรงกับเงื่อนไขการค้นหา"
                : "ยังไม่มีรายการสื่อประชาสัมพันธ์"}
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {items.length
                ? "ลองล้างตัวกรองหรือเปลี่ยนคำค้นหาใหม่"
                : "กดปุ่ม “เพิ่มสื่อใหม่” เพื่ออัปโหลดรูปภาพหรือวิดีโอขึ้นจอแสดงผล"}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item) => (
              <MediaCard
                key={item.id}
                item={item}
                index={items.findIndex((x) => x.id === item.id)}
                totalCount={items.length}
                mediaRevision={mediaRevision}
                servicePoints={servicePoints}
                working={working}
                onReorder={(target, dir) => void handleReorder(target, dir)}
                onUpdate={(target, changes) =>
                  void handleUpdate(target, changes)
                }
                onEdit={openEditEditor}
                onRemove={(target) => void handleRemove(target)}
              />
            ))}
          </div>
        )}
      </div>

      {editor && (
        <MediaEditorModal
          editor={editor}
          onChange={setEditor}
          onClose={() => setEditor(null)}
          onSubmit={handleSave}
          file={file}
          onFileChange={setFile}
          replaceFile={replaceFile}
          onReplaceFileChange={setReplaceFile}
          localPreview={localPreview}
          servicePoints={servicePoints}
          servicePointsLoading={servicePointsLoading}
          servicePointError={servicePointError}
          pointSearch={pointSearch}
          onPointSearchChange={setPointSearch}
          working={working}
          error={error}
          onClearError={() => setError("")}
          onSetError={setError}
        />
      )}
    </main>
  );
}

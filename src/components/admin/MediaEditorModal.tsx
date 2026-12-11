"use client";

import type { FormEvent } from "react";
import {
  CloudUpload,
  FileImage,
  FileText,
  Film,
  Globe2,
  LoaderCircle,
  Monitor,
  Save,
  Search,
  X,
} from "lucide-react";
import type { MediaKind } from "@/lib/media/model";
import { validateSelectedMedia, type Editor, type PointOption } from "./types";

interface MediaEditorModalProps {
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
}

const INPUT_CLASS =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

const LABEL_CLASS = "block text-xs font-extrabold tracking-wide text-slate-700";

export function MediaEditorModal({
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
}: MediaEditorModalProps) {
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

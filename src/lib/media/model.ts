import type { MediaRow } from "@/db/schema/media-schema";

export type MediaKind = "image" | "video" | "info";

export type MediaSlide = {
  id: string;
  type: MediaKind;
  category: string;
  eyebrow: string;
  title: [string, string];
  detail: string;
  notes: string[];
  src?: string;
  durationMs: number;
  sortOrder: number;
  enabled: boolean;
  fit: "cover" | "contain";
  originalName?: string;

  // [] = แสดงทุกจุดบริการ
  // ["110", "113"] = แสดงเฉพาะจุดที่เลือก
  servicePointIds: string[];
};

export const mediaFileUrl = (fileName: string): string =>
  `/api/media/${encodeURIComponent(fileName)}`;

/**
 * แปลง JSON string จากฐานข้อมูลให้เป็น string[]
 * - รองรับ null / undefined / ค่าว่าง
 * - trim ข้อความ
 * - ตัดค่าซ้ำ
 * - ตัดค่าที่ไม่ใช่ string
 */
function parseStringArray(value: string | null | undefined): string[] {
  if (!value || !value.trim()) return [];

  try {
    const parsed: unknown = JSON.parse(value);

    if (!Array.isArray(parsed)) return [];

    const cleaned = parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    return [...new Set(cleaned)];
  } catch {
    return [];
  }
}

/**
 * แปลงข้อมูลจาก DB -> MediaSlide
 */
export function toMediaSlide(row: MediaRow): MediaSlide {
  const notes = parseStringArray(row.notesJson);
  const servicePointIds = parseStringArray(row.servicePointIdsJson);

  return {
    id: row.id,
    type:
      row.kind === "image" || row.kind === "video" || row.kind === "info"
        ? row.kind
        : "info",

    category: row.category,
    eyebrow: row.eyebrow,
    title: [row.title1, row.title2 || ""],
    detail: row.detail,
    notes,

    src: row.fileName ? mediaFileUrl(row.fileName) : undefined,
    originalName: row.originalName ?? undefined,

    durationMs: row.durationMs,
    sortOrder: row.sortOrder,
    enabled: row.enabled,
    fit: row.fit === "cover" ? "cover" : "contain",

    servicePointIds,
  };
}

/**
 * ตรวจสอบว่าสื่อนี้ควรแสดงใน service point นี้หรือไม่
 * - [] = แสดงทุกจุดบริการ
 */
export function isMediaVisibleAtServicePoint(
  media: Pick<MediaSlide, "servicePointIds">,
  servicePointId: string | number,
): boolean {
  const targetId = String(servicePointId).trim();

  if (media.servicePointIds.length === 0) {
    return true;
  }

  return media.servicePointIds.includes(targetId);
}

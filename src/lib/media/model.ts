import type { MediaRow } from "@/db/schema";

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
};
export const mediaFileUrl = (fileName: string) =>
  `/api/media/${encodeURIComponent(fileName)}`;
export function toMediaSlide(row: MediaRow): MediaSlide {
  let notes: string[] = [];
  try {
    const parsed: unknown = JSON.parse(row.notesJson);
    if (Array.isArray(parsed))
      notes = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    /* fallback for malformed old data */
  }
  return {
    id: row.id,
    type: row.kind as MediaKind,
    category: row.category,
    eyebrow: row.eyebrow,
    title: [row.title1, row.title2],
    detail: row.detail,
    notes,
    ...(row.fileName
      ? {
          src: mediaFileUrl(row.fileName),
          originalName: row.originalName ?? undefined,
        }
      : {}),
    durationMs: row.durationMs,
    sortOrder: row.sortOrder,
    enabled: row.enabled,
    fit: row.fit === "cover" ? "cover" : "contain",
  };
}

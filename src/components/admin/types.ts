import type { MediaKind, MediaSlide } from "@/lib/media/model";

export type PointOption = {
  id: string;
  name: string;
};

export type DisplayScope = "all" | "selected";
export type StatusFilter = "all" | "enabled" | "disabled";

export type Editor = {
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

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 1024 * 1024 * 1024;

export function getTargets(item: MediaSlide): string[] {
  return Array.isArray(item.servicePointIds)
    ? item.servicePointIds.map(String)
    : [];
}

export function validateSelectedMedia(
  selected: File,
  kind: MediaKind,
): string | null {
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

export const createFreshEditor = (order = 0): Editor => ({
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

export const createEditorFromItem = (item: MediaSlide): Editor => {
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

export function buildMediaPayload(editor: Editor) {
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

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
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

export function notifyMediaChanged() {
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

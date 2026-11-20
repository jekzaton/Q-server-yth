export class MediaValidationError extends Error {}
export type MediaInput = {
  kind: "image" | "video" | "info";
  category: string;
  eyebrow: string;
  title1: string;
  title2: string;
  detail: string;
  notes: string[];
  durationMs: number;
  sortOrder: number;
  enabled: boolean;
  fit: "contain" | "cover";
};
function fail(label: string): never {
  throw new MediaValidationError(`ข้อมูล ${label} ไม่ถูกต้อง`);
}
function str(
  obj: Record<string, unknown>,
  key: string,
  max: number,
  required = false,
  fallback = "",
) {
  const value = obj[key] == null ? fallback : obj[key];
  if (typeof value !== "string") return fail(key);
  const result = value.trim();
  if (result.length > max || (required && result.length === 0))
    return fail(key);
  return result;
}
function num(
  obj: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  fallback: number,
) {
  const value = obj[key] == null ? fallback : obj[key];
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    return fail(key);
  return value;
}
export function parseMediaInput(input: unknown): MediaInput {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return fail("สื่อ");
  const obj = input as Record<string, unknown>;
  if (obj.kind !== "image" && obj.kind !== "video" && obj.kind !== "info")
    return fail("ประเภท");
  if (obj.fit !== undefined && obj.fit !== "contain" && obj.fit !== "cover")
    return fail("การแสดงผล");
  const notes = obj.notes ?? [];
  if (
    !Array.isArray(notes) ||
    notes.length > 3 ||
    notes.some((x) => typeof x !== "string" || x.trim().length > 120)
  )
    return fail("หมายเหตุ");
  if (obj.enabled !== undefined && typeof obj.enabled !== "boolean")
    return fail("สถานะ");
  return {
    kind: obj.kind,
    category: str(obj, "category", 150, true),
    eyebrow: str(obj, "eyebrow", 150, false, "HEALTH EDUCATION"),
    title1: str(obj, "title1", 255, true),
    title2: str(obj, "title2", 255),
    detail: str(obj, "detail", 3000),
    notes: notes.map((x: string) => x.trim()),
    durationMs: num(obj, "durationMs", 3000, 300000, 12000),
    sortOrder: num(obj, "sortOrder", 0, 1000000, 0),
    enabled: (obj.enabled ?? true) as boolean,
    fit: (obj.fit ?? "contain") as "cover" | "contain",
  };
}
export const mediaInputSchema = { parse: parseMediaInput };
export function fromForm(data: FormData) {
  let notes: unknown;
  try {
    notes = JSON.parse(String(data.get("notes") || "[]"));
  } catch {
    return fail("หมายเหตุ");
  }
  return parseMediaInput({
    kind: data.get("kind"),
    category: data.get("category"),
    eyebrow: data.get("eyebrow"),
    title1: data.get("title1"),
    title2: data.get("title2"),
    detail: data.get("detail"),
    notes,
    durationMs: Number(data.get("durationMs") || 12000),
    sortOrder: Number(data.get("sortOrder") || 0),
    enabled: data.get("enabled") === "true",
    fit: data.get("fit") || "contain",
  });
}

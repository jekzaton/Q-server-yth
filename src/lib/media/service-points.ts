export function parseServicePointIds(value: unknown): string[] {
  let input = value;

  // รองรับ FormData ที่ส่ง JSON string
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      throw new Error("รูปแบบจุดบริการไม่ถูกต้อง");
    }
  }

  if (!Array.isArray(input)) {
    throw new Error("จุดบริการต้องเป็นรายการ");
  }

  if (
    input.length > 100 ||
    !input.every((id) => typeof id === "string" && /^\d{1,10}$/.test(id))
  ) {
    throw new Error("รหัสจุดบริการไม่ถูกต้อง");
  }

  return [...new Set(input)];
}

export function serializeServicePointIds(value: unknown): string {
  return JSON.stringify(parseServicePointIds(value));
}

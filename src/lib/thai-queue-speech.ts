const THAI_DIGIT_WORDS: Record<string, string> = {
  "0": "ศูนย์",
  "1": "หนึ่ง",
  "2": "สอง",
  "3": "สาม",
  "4": "สี่",
  "5": "ห้า",
  "6": "หก",
  "7": "เจ็ด",
  "8": "แปด",
  "9": "เก้า",
};

const THAI_LETTER_WORDS: Record<string, string> = {
  A: "เอ",
  B: "บี",
  C: "ซี",
  D: "ดี",
  E: "อี",
  F: "เอฟ",
  G: "จี",
  H: "เอช",
  I: "ไอ",
  J: "เจ",
  K: "เค",
  L: "แอล",
  M: "เอ็ม",
  N: "เอ็น",
  O: "โอ",
  P: "พี",
  Q: "คิว",
  R: "อาร์",
  S: "เอส",
  T: "ที",
  U: "ยู",
  V: "วี",
  W: "ดับเบิลยู",
  X: "เอ็กซ์",
  Y: "วาย",
  Z: "แซด",
};

/**
 * แปลงรหัสคิวเป็นคำอ่านทีละหลัก เช่น
 * "121" -> "หนึ่ง สอง หนึ่ง"
 * "007" -> "ศูนย์ ศูนย์ เจ็ด"
 * "A15" -> "เอ หนึ่ง ห้า"
 */
export function spellQueueCodeThai(queueNumber: string): string {
  const cleaned = queueNumber.trim().toUpperCase();
  if (!cleaned) return "";

  return cleaned
    .split("")
    .map((char) => {
      if (THAI_DIGIT_WORDS[char]) return THAI_DIGIT_WORDS[char];
      if (THAI_LETTER_WORDS[char]) return THAI_LETTER_WORDS[char];
      if (char === "-" || char === "/") return "ขีด";
      return char;
    })
    .filter(Boolean)
    .join(" ");
}

/**
 * สร้างประโยคประกาศภาษาไทยพร้อมการเว้นจังหวะที่เป็นธรรมชาติ
 * ตัวอย่างผลลัพธ์:
 * "คิวที่  หนึ่ง สอง หนึ่ง , เชิญที่จุดบริการ , ห้องตรวจฉุกเฉิน , ค่ะ"
 */
export function buildNaturalThaiQueuePhrase(
  queueNumber: string,
  servicePointName: string,
): string {
  const spelledQueue = spellQueueCodeThai(queueNumber);
  const cleanServicePoint = servicePointName
    .trim()
    .replace(/^(เชิญที่\s*)?(จุดบริการ|ช่องบริการ)\s*/g, "");

  // ใช้เครื่องหมายจุลภาค + เว้นวรรคเพื่อให้ TTS หยุดหายใจสั้นๆ ระหว่างช่วงอย่างเป็นธรรมชาติ
  return `คิวที่  ${spelledQueue} , เชิญที่จุดบริการ , ${cleanServicePoint} , ค่ะ`;
}

/**
 * แยกประโยคเป็นท่อนย่อย (Segments) สำหรับเล่นทีละท่อนพร้อมหน่วงจังหวะจริง
 * ช่วยให้ทั้ง Browser TTS และ Server MP3 เว้นวรรคได้แม่นยำไม่พูดรวบคำ
 */
export function buildThaiSpeechSegments(
  queueNumber: string,
  servicePointName: string,
): Array<{ text: string; pauseAfterMs: number }> {
  const spelledQueue = spellQueueCodeThai(queueNumber);
  const cleanServicePoint = servicePointName
    .trim()
    .replace(/^(เชิญที่\s*)?(จุดบริการ|ช่องบริการ)\s*/g, "");

  return [
    { text: `คิวที่ ${spelledQueue}`, pauseAfterMs: 280 },
    { text: "เชิญที่จุดบริการ", pauseAfterMs: 220 },
    { text: `${cleanServicePoint} ค่ะ`, pauseAfterMs: 0 },
  ];
}

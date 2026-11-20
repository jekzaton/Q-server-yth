export type MediaSlide = {
  id: string;
  type: "image" | "video" | "info";
  category: string;
  eyebrow: string;
  title: [string, string];
  detail: string;
  notes: string[];
  src?: string;
  poster?: string;
  durationMs?: number;
};

export const slides: MediaSlide[] = [
  {
    id: "health-01",
    type: "image",
    category: "สุขภาพดีเริ่มต้นที่ตัวเรา",
    eyebrow: "HEALTH EDUCATION",
    title: ["ใส่ใจสุขภาพ", "ตรวจสุขภาพประจำปี"],
    detail:
      "ตรวจสุขภาพตามช่วงวัยและปัจจัยเสี่ยง เพื่อช่วยค้นหาปัญหาสุขภาพตั้งแต่ระยะแรก",
    notes: ["ประเมินความเสี่ยง", "ตรวจตามคำแนะนำ", "ติดตามผล"],
    src: "/media/health-01.jpg",
    durationMs: 12000,
  },
  {
    id: "health-02",
    type: "image",
    category: "สุขภาพและการป้องกันโรค",
    eyebrow: "HEALTHY LIFESTYLE",
    title: ["ลดหวาน มัน เค็ม", "เพิ่มสุขภาพดี"],
    detail: "เลือกรับประทานอาหารที่หลากหลาย ลดอาหารหวานจัด เค็มจัด และไขมันสูง",
    notes: ["ลดน้ำตาล", "ลดโซเดียม", "กินผักผลไม้"],
    src: "/media/health-02.jpg",
    durationMs: 15000,
  },
  {
    id: "diabetes-video",
    type: "video",
    category: "วิดีโอให้ความรู้",
    eyebrow: "HEALTH VIDEO",
    title: ["ความรู้เรื่องเบาหวาน", "ดูแลตัวเองอย่างถูกวิธี"],
    detail: "เรียนรู้การดูแลสุขภาพและป้องกันภาวะแทรกซ้อน",
    notes: ["ดูแลอาหาร", "ออกกำลังกาย", "ติดตามการรักษา"],
    src: "/media/diabetes.mp4",
    poster: "/media/video-poster.jpg",
  },
  {
    id: "health-03",
    type: "image",
    category: "สุขอนามัย",
    eyebrow: "PREVENTION",
    title: ["ล้างมือให้สะอาด", "ลดการแพร่กระจายเชื้อ"],
    detail: "ล้างมือด้วยสบู่และน้ำ หรือใช้แอลกอฮอล์ล้างมืออย่างเหมาะสม",
    notes: ["ก่อนรับประทานอาหาร", "หลังใช้ห้องน้ำ", "หลังไอจาม"],
    src: "/media/health-03.jpg",
    durationMs: 12000,
  },
  {
    id: "welcome",
    type: "info",
    category: "ยินดีต้อนรับ",
    eyebrow: "YANG TALAT HOSPITAL",
    title: ["บริการด้วยหัวใจ", "ใส่ใจทุกการดูแล"],
    detail:
      "โรงพยาบาลยางตลาด มุ่งมั่นพัฒนาคุณภาพบริการ เพื่อสุขภาพที่ดีของประชาชน",
    notes: ["บริการด้วยใจ", "ดูแลอย่างเท่าเทียม", "พัฒนาคุณภาพ"],
    durationMs: 12000,
  },
];

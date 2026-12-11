import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // สร้างชุดรันแบบ Standalone ลดขนาด Image และประหยัด RAM บน Raspberry Pi 4
  output: "standalone",

  // ปิด Image Optimization ใน Node.js เพื่อลดภาระ CPU บน ARM64 / Pi 4
  images: {
    unoptimized: true,
  },

  // ไม่รวมโฟลเดอร์ storage (วิดีโอ/แคชเสียง) เข้าไปในไฟล์ Build เพราะ Mount ผ่าน Docker Volume แยกแล้ว
  outputFileTracingExcludes: {
    "*": ["./storage/**/*"],
  },

  // ป้องกันการ Bundle Native Addon ตอน Build ใน Docker Alpine
  serverExternalPackages: ["better-sqlite3"],

  compress: true,
  poweredByHeader: false,

  // เปิด CORS ให้จอแสดงผล (Pi 4 / Kiosk) เครื่องอื่นใน LAN ดึงคิวและสื่อข้ามเครื่องได้
  async headers() {
    return [
      {
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "Content-Type, Range" },
        ],
      },
    ];
  },
};

export default nextConfig;

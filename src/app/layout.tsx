import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "YTH Queue • ระบบคิวรอรับบริการ",
  description: "จอแสดงคิวรับบริการ โรงพยาบาลยางตลาด เชื่อมต่อ HOSxP และ Q4U",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}

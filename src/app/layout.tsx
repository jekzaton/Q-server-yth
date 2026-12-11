import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import { APP_INFO } from "@/lib/constant";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
  variable: "--font-noto-sans-thai",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#020617",
};

export const metadata: Metadata = {
  title: {
    default: `${APP_INFO.systemName} • ${APP_INFO.organization}`,
    template: `%s | ${APP_INFO.organization}`,
  },
  description: `${APP_INFO.systemName} ${APP_INFO.organization} (${APP_INFO.creditLabel})`,
  icons: {
    icon: [
      { url: "/images/favicon.ico", sizes: "any" },
      { url: "/images/logo-icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/images/favicon.ico",
    apple: "/images/lghos.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={notoSansThai.variable}>
      <body
        className={`${notoSansThai.className} min-h-dvh antialiased bg-slate-950 text-slate-50 selection:bg-teal-500/30 selection:text-teal-100`}
      >
        {children}
      </body>
    </html>
  );
}

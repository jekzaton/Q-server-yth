"use client";

import React, { memo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ExternalLink,
  LogOut,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export interface AdminHeaderProps {
  /** สถานะกำลังโหลดหรือบันทึกข้อมูล */
  working?: boolean;
  /** กดปุ่มรีเฟรชรายการ */
  onReload: () => void | Promise<unknown>;
  /** กดปุ่มออกจากระบบ */
  onLogout: () => void | Promise<unknown>;
  /** ป้ายกำกับด้านบนสุด (ค่าเริ่มต้น: YANGTALAD HOSPITAL · OPD DISPLAY ADMIN) */
  eyebrow?: string;
  /** หัวข้อหลักของหน้า */
  title?: string;
  /** คำอธิบายย่อย */
  subtitle?: string;
  /** แสดงปุ่มลัดเปิดหน้าจอแสดงคิว */
  displayHref?: string;
}

const AdminHeader = memo(function AdminHeader({
  working = false,
  onReload,
  onLogout,
  eyebrow = "YANGTALAD HOSPITAL · OPD DISPLAY ADMIN",
  title = "จัดการสื่อประชาสัมพันธ์",
  subtitle = "ควบคุมรูปภาพ วิดีโอ สไลด์ข้อมูล และเสียงประกาศบนจอเรียกคิว",
  displayHref = "/",
}: AdminHeaderProps) {
  const [logoError, setLogoError] = useState(false);

  return (
    <header className="relative overflow-hidden border-b border-teal-300/20 bg-gradient-to-br from-[#04233d] via-[#065173] to-[#00827b] text-white shadow-lg shadow-slate-900/15">
      {/* แสงไฮไลต์พื้นหลังเพิ่มมิติแบบไม่กินทรัพยากรเครื่อง */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(45,212,191,0.18),transparent_48%),radial-gradient(circle_at_88%_10%,rgba(56,189,248,0.2),transparent_42%)]"
      />
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-sky-300/70 via-teal-200 to-emerald-300/80"
      />

      <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-6 sm:px-10 sm:py-7">
        {/* ฝั่งซ้าย: โลโก้หน่วยงาน + ชื่อระบบ */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative flex h-15 w-15 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-lg shadow-slate-950/25 ring-2 ring-white/30">
            {!logoError ? (
              <img
                src="/images/lghos.png"
                alt="โลโก้โรงพยาบาลยางตลาด"
                decoding="async"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <Building2 className="h-7 w-7 text-[#065173]" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/30 bg-white/10 px-3 py-0.5 text-[11px] font-bold tracking-[0.18em] text-teal-100">
                <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
                {eyebrow}
              </span>
            </div>

            <h1 className="mt-1.5 text-2xl font-black tracking-tight text-white drop-shadow-sm sm:text-3xl">
              {title}
            </h1>

            <p className="mt-1 text-xs leading-relaxed text-sky-100/90 sm:text-sm">
              {subtitle}
            </p>
          </div>
        </div>

        {/* ฝั่งขวา: แถบปุ่มควบคุม */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {displayHref && (
            <Link
              href={displayHref}
              target="_blank"
              rel="noopener noreferrer"
              title="เปิดหน้าจอแสดงผลคิวในแท็บใหม่"
              className="inline-flex items-center gap-2 rounded-xl border border-teal-200/30 bg-teal-400/15 px-4 py-2.5 text-xs font-bold text-teal-50 shadow-sm transition-all duration-150 hover:border-teal-200/50 hover:bg-teal-400/25 sm:text-sm"
            >
              <ExternalLink className="h-4 w-4 text-teal-200 shrink-0" />
              <span>เปิดจอเรียกคิว</span>
            </Link>
          )}

          <button
            type="button"
            disabled={working}
            onClick={() => void onReload()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all duration-150 hover:border-white/40 hover:bg-white/22 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <RefreshCw
              className={`h-4 w-4 shrink-0 ${working ? "animate-spin text-teal-200" : ""}`}
            />
            <span>รีเฟรช</span>
          </button>

          <button
            type="button"
            disabled={working}
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-slate-950/35 px-4 py-2.5 text-xs font-bold text-slate-100 shadow-sm transition-all duration-150 hover:border-rose-300/45 hover:bg-rose-600/80 hover:text-white active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>
    </header>
  );
});

export default AdminHeader;

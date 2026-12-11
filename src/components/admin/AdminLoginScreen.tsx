"use client";

import { useState, type FormEvent } from "react";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  LoaderCircle,
  AlertCircle,
  LockKeyhole,
} from "lucide-react";

interface AdminLoginScreenProps {
  password: string;
  onPasswordChange: (value: string) => void;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  working: boolean;
  error: string;
}

export function AdminLoginScreen({
  password,
  onPasswordChange,
  onSubmit,
  working,
  error,
}: AdminLoginScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-slate-950 via-[#06385c] to-teal-900 px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-teal-400/15 blur-3xl"
      />

      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-md rounded-3xl border border-white/15 bg-white p-8 shadow-2xl sm:p-10"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 p-1.5 shadow-sm">
            {!logoError ? (
              <img
                src="/images/lghos.png"
                alt="โลโก้โรงพยาบาลยางตลาด"
                onError={() => setLogoError(true)}
                className="h-full w-full object-contain"
              />
            ) : (
              <ShieldCheck size={30} className="text-sky-700" />
            )}
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-teal-700">
              YANG TALAT HOSPITAL
            </span>
            <p className="mt-1 text-xs font-medium text-slate-500">
              ระบบจัดการสื่อหน้าจอเรียกคิว OPD
            </p>
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-black tracking-tight text-slate-900">
          เข้าสู่ระบบผู้ดูแลสื่อ
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
          จัดการรูปภาพ วิดีโอประชาสัมพันธ์ และทดสอบเสียงเรียกคิว
        </p>

        <div className="mt-7">
          <label
            htmlFor="adminPass"
            className="flex items-center gap-1.5 text-sm font-bold text-slate-700"
          >
            <LockKeyhole size={15} className="text-sky-700" />
            รหัสผ่านผู้ดูแลระบบ
          </label>
          <div className="relative mt-2">
            <input
              id="adminPass"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="กรอกรหัสผ่านผู้ดูแลระบบ"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-3 pl-4 pr-11 text-slate-900 outline-none transition focus:border-sky-500 focus:bg-white focus:ring-4 focus:ring-sky-500/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={working}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#064e7a] to-[#0b8c84] px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-sky-900/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {working ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              <span>กำลังตรวจสอบสิทธิ์...</span>
            </>
          ) : (
            <span>เข้าสู่ระบบจัดการสื่อ</span>
          )}
        </button>
      </form>
    </main>
  );
}

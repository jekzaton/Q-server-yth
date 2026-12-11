"use client";

import { Clapperboard, Eye, FileImage, Film } from "lucide-react";
import type { MediaSlide } from "@/lib/media/model";

interface MediaStatsBarProps {
  items: MediaSlide[];
}

export function MediaStatsBar({ items }: MediaStatsBarProps) {
  const enabledCount = items.filter((x) => x.enabled).length;
  const imageCount = items.filter((x) => x.type === "image").length;
  const videoCount = items.filter((x) => x.type === "video").length;

  const stats = [
    {
      label: "รายการทั้งหมด",
      sub: "สื่อในคลังระบบ",
      value: items.length,
      icon: Clapperboard,
      iconBg: "bg-sky-50 text-sky-700 border-sky-100",
      accent: "from-sky-600 to-cyan-500",
    },
    {
      label: "กำลังเผยแพร่",
      sub: "เปิดแสดงบนจอคิว",
      value: enabledCount,
      icon: Eye,
      iconBg: "bg-emerald-50 text-emerald-700 border-emerald-100",
      accent: "from-emerald-600 to-teal-500",
    },
    {
      label: "รูปภาพ",
      sub: "โปสเตอร์ / อินโฟกราฟิก",
      value: imageCount,
      icon: FileImage,
      iconBg: "bg-indigo-50 text-indigo-700 border-indigo-100",
      accent: "from-indigo-600 to-sky-500",
    },
    {
      label: "วิดีโอ",
      sub: "คลิปประชาสัมพันธ์",
      value: videoCount,
      icon: Film,
      iconBg: "bg-amber-50 text-amber-700 border-amber-100",
      accent: "from-amber-500 to-orange-500",
    },
  ];

  return (
    <section
      aria-label="สรุปจำนวนสื่อประชาสัมพันธ์"
      className="grid grid-cols-2 gap-3.5 lg:grid-cols-4"
    >
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div
            className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${stat.accent} opacity-80`}
          />
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-700">{stat.label}</p>
              <p className="mt-0.5 text-xs text-slate-400">{stat.sub}</p>
            </div>
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${stat.iconBg}`}
            >
              <stat.icon size={20} />
            </span>
          </div>
          <p className="mt-4 text-3xl font-black tracking-tight text-slate-900 tabular-nums">
            {stat.value.toLocaleString("th-TH")}
          </p>
        </div>
      ))}
    </section>
  );
}

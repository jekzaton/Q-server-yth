"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  CloudUpload,
  Eye,
  EyeOff,
  FileImage,
  Film,
  LoaderCircle,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  X,
  AlertCircle,
  Image as ImageIcon,
  Monitor,
  Search,
  Globe2,
  ListFilter,
  RotateCcw,
} from "lucide-react";
import type { MediaKind, MediaSlide } from "@/lib/media/model";
import VoiceTester from "@/components/admin/VoiceTester";

type PointOption = { id: string; name: string };
function getTargets(item: MediaSlide): string[] {
  return Array.isArray(item.servicePointIds)
    ? item.servicePointIds.map(String)
    : [];
}

type DisplayScope = "all" | "selected";
type StatusFilter = "all" | "enabled" | "disabled";

const MAX_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 1024 * 1024 * 1024;

function validateSelectedMedia(selected: File, kind: MediaKind): string | null {
  if (kind === "info") return "สื่อข้อความไม่ต้องอัปโหลดไฟล์";
  if (selected.size === 0) return "ไม่สามารถอัปโหลดไฟล์ว่างได้";
  const limit = kind === "video" ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
  if (selected.size > limit) {
    return kind === "video"
      ? "วิดีโอมีขนาดเกิน 1 GB กรุณาเลือกไฟล์ใหม่"
      : "รูปภาพมีขนาดเกิน 15 MB กรุณาเลือกไฟล์ใหม่";
  }
  return null;
}

type Editor = {
  id?: string;
  kind: MediaKind;
  category: string;
  eyebrow: string;
  title1: string;
  title2: string;
  detail: string;
  notes: string;
  durationSeconds: number;
  sortOrder: number;
  enabled: boolean;
  fit: "cover" | "contain";
  displayScope: DisplayScope;
  servicePointIds: string[]; // [] = แสดงทุกจุดบริการ (เฉพาะเมื่อ scope = all)
};
const fresh = (order = 0): Editor => ({
  kind: "image",
  category: "ประชาสัมพันธ์สุขภาพ",
  eyebrow: "HEALTH EDUCATION",
  title1: "",
  title2: "",
  detail: "",
  notes: "",
  durationSeconds: 12,
  sortOrder: order,
  enabled: true,
  fit: "contain",
  displayScope: "all",
  servicePointIds: [],
});
const fromItem = (x: MediaSlide): Editor => ({
  id: x.id,
  kind: x.type,
  category: x.category,
  eyebrow: x.eyebrow,
  title1: x.title[0],
  title2: x.title[1],
  detail: x.detail,
  notes: x.notes.join("\n"),
  durationSeconds: x.durationMs / 1000,
  sortOrder: x.sortOrder,
  enabled: x.enabled,
  fit: x.fit,
  displayScope: getTargets(x).length > 0 ? "selected" : "all",
  servicePointIds: getTargets(x),
});
function payload(x: Editor) {
  return {
    kind: x.kind,
    category: x.category,
    eyebrow: x.eyebrow,
    title1: x.title1,
    title2: x.title2,
    detail: x.detail,
    notes: x.notes
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3),
    durationMs: Math.round(x.durationSeconds * 1000),
    sortOrder: x.sortOrder,
    enabled: x.enabled,
    fit: x.fit,
    servicePointIds: x.displayScope === "all" ? [] : x.servicePointIds,
  };
}
class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: "same-origin",
      cache: "no-store",
      ...init,
    });
  } catch {
    throw new ApiError("ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้", 0);
  }

  const body: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : `HTTP ${res.status}`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

function notifyMediaChanged() {
  // Notify the player in this tab and other same-origin tabs immediately.
  // Displays on other computers will update on their next API poll.
  window.dispatchEvent(new Event("yth-media-updated"));
  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("yth-media-updated");
      channel.postMessage({ type: "media-changed" });
      channel.close();
    }
  } catch (error) {
    // A notification failure must not turn a successful database save into an error.
    console.warn("[MEDIA ADMIN] notification unavailable", error);
  }
}

export default function MediaAdmin() {
  const [items, setItems] = useState<MediaSlide[]>([]);
  const [authenticated, setAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);
  const [working, setWorking] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | MediaKind>("all");
  const [mediaRevision, setMediaRevision] = useState(0);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [servicePoints, setServicePoints] = useState<PointOption[]>([]);
  const [servicePointError, setServicePointError] = useState("");
  const [pointSearch, setPointSearch] = useState("");
  const [mediaSearch, setMediaSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [targetFilter, setTargetFilter] = useState("all");
  const [servicePointsLoading, setServicePointsLoading] = useState(true);

  useEffect(() => {
    const selected = editor?.id ? replaceFile : file;
    if (!selected || editor?.kind === "info") {
      setLocalPreview(null);
      return;
    }
    const url = URL.createObjectURL(selected);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file, replaceFile, editor?.id, editor?.kind]);

  // ตรวจสถานะจาก HTTP 401 โดยตรง ไม่ตรวจข้อความ Error ภาษาไทย
  const reload = useCallback(async (): Promise<boolean> => {
    try {
      const data = await request<{ items: MediaSlide[] }>("/api/admin/media");
      if (!Array.isArray(data.items)) {
        throw new Error("รูปแบบข้อมูลสื่อไม่ถูกต้อง");
      }
      setItems(data.items);
      setMediaRevision((v) => v + 1);
      setAuthenticated(true);
      setError("");
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setAuthenticated(false);
        setItems([]);
        setError("");
      } else {
        // หากเป็นการโหลดครั้งแรก อย่าค้างอยู่ที่ 'กำลังตรวจสอบสิทธิ์'
        setAuthenticated((previous) => previous ?? false);
        setError(err instanceof Error ? err.message : "โหลดข้อมูลไม่สำเร็จ");
      }
      return false;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  // ใช้ API จุดบริการเดิมของ Dashboard ไม่ต้องสร้าง API รายชื่อใหม่
  useEffect(() => {
    const controller = new AbortController();
    setServicePointsLoading(true);
    void fetch("/api/queue/service-points", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("โหลดรายชื่อจุดบริการไม่สำเร็จ");
        return (await response.json()) as { points?: PointOption[] };
      })
      .then((result) => {
        if (controller.signal.aborted) return;
        setServicePoints(
          Array.isArray(result.points)
            ? result.points.map((point) => ({
                id: String(point.id),
                name: String(point.name),
              }))
            : [],
        );
        setServicePointError("");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setServicePointError(
          err instanceof Error ? err.message : "โหลดจุดบริการไม่สำเร็จ",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setServicePointsLoading(false);
      });
    return () => controller.abort();
  }, []);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (working) return;
    if (!password.trim()) {
      setError("กรุณากรอกรหัสผ่าน");
      return;
    }

    setWorking(true);
    setError("");
    setNotice("");
    try {
      const data = await request<{ ok: boolean }>("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (data.ok !== true) {
        throw new Error("เซิร์ฟเวอร์ไม่ยืนยันการเข้าสู่ระบบ");
      }
      // ยืนยันว่า Cookie ใช้งานได้และอ่านรายการได้จริง
      const loaded = await reload();
      if (loaded) {
        setPassword("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "เข้าสู่ระบบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }

  async function logout() {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await request("/api/admin/logout", { method: "POST" });
      setAuthenticated(false);
      setItems([]);
      setEditor(null);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ออกจากระบบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }
  function newItem() {
    setEditor(
      fresh(
        items.length ? Math.max(...items.map((x) => x.sortOrder)) + 10 : 10,
      ),
    );
    setFile(null);
    setReplaceFile(null);
    setPointSearch("");
    setError("");
    setNotice("");
  }
  function editItem(item: MediaSlide) {
    setEditor(fromItem(item));
    setFile(null);
    setReplaceFile(null);
    setPointSearch("");
    setError("");
    setNotice("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editor || working) return;
    if (!editor.id && editor.kind !== "info" && !file) {
      setError("กรุณาเลือกไฟล์รูปภาพหรือวิดีโอ");
      return;
    }
    if (editor.displayScope === "selected") {
      if (servicePointsLoading || servicePointError) {
        setError("ยังโหลดข้อมูลจุดบริการไม่สำเร็จ กรุณาตรวจสอบแล้วลองใหม่");
        return;
      }
      if (editor.servicePointIds.length === 0) {
        setError("กรุณาเลือกอย่างน้อย 1 จุดบริการ หรือเปลี่ยนเป็นแสดงทุกจุด");
        return;
      }
      const validIds = new Set(servicePoints.map((point) => point.id));
      if (editor.servicePointIds.some((id) => !validIds.has(id))) {
        setError("มีรหัสจุดบริการที่ไม่อยู่ในรายการ กรุณาตรวจสอบใหม่");
        return;
      }
    }
    const selectedUpload = editor.id ? replaceFile : file;
    if (selectedUpload) {
      const validationError = validateSelectedMedia(
        selectedUpload,
        editor.kind,
      );
      if (validationError) {
        setError(validationError);
        return;
      }
    }

    setWorking(true);
    setError("");
    setNotice("");
    try {
      const value = payload(editor);
      const replacedMediaId = editor.id && replaceFile ? editor.id : null;
      const oldSource = replacedMediaId
        ? items.find((item) => item.id === replacedMediaId)?.src
        : undefined;

      if (editor.id) {
        await request(`/api/admin/media/${editor.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });

        // No selected replacement means the original file remains unchanged.
        if (replaceFile) {
          const fd = new FormData();
          fd.set("file", replaceFile);
          const result = await request<{ ok: boolean; changed?: boolean }>(
            `/api/admin/media/${editor.id}/file`,
            { method: "POST", body: fd },
          );
          if (result.ok !== true || result.changed === false) {
            throw new Error("เซิร์ฟเวอร์ยังไม่ได้ยืนยันการเปลี่ยนไฟล์");
          }
        }
      } else {
        const fd = new FormData();
        Object.entries(value).forEach(([key, val]) =>
          fd.set(
            key,
            typeof val === "object" ? JSON.stringify(val) : String(val),
          ),
        );
        if (file) fd.set("file", file);
        await request("/api/admin/media", { method: "POST", body: fd });
      }
      // The server confirmed the create/update (including file replacement).
      notifyMediaChanged();

      // Fetch a fresh list before claiming the replacement is visible.
      const refreshed = await reload();
      if (!refreshed) {
        throw new Error(
          "บันทึกสำเร็จ แต่ยังโหลดรายการสื่อล่าสุดไม่ได้ กรุณารีเฟรชหน้าเว็บ",
        );
      }
      if (replacedMediaId) {
        // The file API should store a new UUID filename. The list must point to it.
        const latest = await request<{ items: MediaSlide[] }>(
          "/api/admin/media",
        );
        const newSource = latest.items.find(
          (item) => item.id === replacedMediaId,
        )?.src;
        if (!newSource || newSource === oldSource) {
          setError(
            "อัปโหลดแล้ว แต่ URL สื่อยังไม่เปลี่ยน กรุณาตรวจฐานข้อมูล file_name และ API รายการสื่อ",
          );
          return;
        }
      }
      setEditor(null);
      setFile(null);
      setReplaceFile(null);
      setNotice(
        replacedMediaId
          ? "เปลี่ยนไฟล์สำเร็จและอัปเดตตัวอย่างสื่อแล้ว"
          : "บันทึกข้อมูลเรียบร้อยแล้ว",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "บันทึกไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }
  async function update(item: MediaSlide, changes: Partial<Editor>) {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      await request(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload({ ...fromItem(item), ...changes })),
      });
      notifyMediaChanged();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "แก้ไขไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }
  async function reorder(item: MediaSlide, direction: -1 | 1) {
    const i = items.findIndex((x) => x.id === item.id);
    const target = items[i + direction];
    if (!target || working) return;
    setWorking(true);
    setError("");
    try {
      // Swap order values; works when sort_order is unique (normal created records).
      const a = fromItem(item),
        b = fromItem(target);
      const temporaryOrder =
        Math.max(0, ...items.map((x) => x.sortOrder)) + 100;
      await request(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload({ ...a, sortOrder: temporaryOrder })),
      });
      await request(`/api/admin/media/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload({ ...b, sortOrder: a.sortOrder })),
      });
      await request(`/api/admin/media/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload({ ...a, sortOrder: b.sortOrder })),
      });
      notifyMediaChanged();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "เปลี่ยนลำดับไม่สำเร็จ");
      await reload();
    } finally {
      setWorking(false);
    }
  }
  async function remove(item: MediaSlide) {
    if (
      !window.confirm(
        `ต้องการลบ "${item.title[0]}" และไฟล์สื่อออกจากระบบหรือไม่?`,
      )
    )
      return;
    setWorking(true);
    setError("");
    try {
      await request(`/api/admin/media/${item.id}`, { method: "DELETE" });
      notifyMediaChanged();
      setNotice("ลบสื่อเรียบร้อยแล้ว");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "ลบไม่สำเร็จ");
    } finally {
      setWorking(false);
    }
  }
  const visible = items.filter((item) => {
    if (filter !== "all" && item.type !== filter) return false;
    if (statusFilter === "enabled" && !item.enabled) return false;
    if (statusFilter === "disabled" && item.enabled) return false;
    const ids = getTargets(item);
    if (targetFilter === "global" && ids.length > 0) return false;
    if (
      targetFilter !== "all" &&
      targetFilter !== "global" &&
      ids.length > 0 &&
      !ids.includes(targetFilter)
    )
      return false;
    const query = mediaSearch.trim().toLocaleLowerCase();
    return (
      !query ||
      [
        item.title.join(" "),
        item.category,
        item.detail,
        item.eyebrow,
        item.originalName ?? "",
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(query)
    );
  });
  const enabledCount = items.filter((x) => x.enabled).length;

  if (authenticated === null)
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-slate-50 text-slate-600">
        <LoaderCircle className="animate-spin" /> กำลังตรวจสอบสิทธิ์...
      </div>
    );
  if (!authenticated)
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#051e39] via-[#075e83] to-[#06a18f] px-4 py-10">
        <form
          onSubmit={login}
          className="w-full max-w-md rounded-[28px] border border-white/20 bg-white p-8 shadow-2xl sm:p-10"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
            <ShieldCheck size={30} />
          </span>
          <h1 className="mt-5 text-2xl font-black text-slate-900">
            จัดการสื่อประชาสัมพันธ์
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            โรงพยาบาลยางตลาด · ระบบแสดงคิว OPD
          </p>
          <label
            htmlFor="adminPass"
            className="mt-8 block text-sm font-bold text-slate-700"
          >
            รหัสผ่านผู้ดูแลระบบ
          </label>
          <input
            id="adminPass"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="กรอกรหัสผ่าน"
            className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          />
          {error && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              {error}
            </p>
          )}
          <button
            disabled={working}
            className="mt-5 w-full rounded-xl bg-sky-700 px-4 py-3 font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
          >
            {working ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบจัดการสื่อ"}
          </button>
        </form>
      </main>
    );

  return (
    <main className="min-h-screen bg-[#f3f7fb] text-slate-800">
      <div className="bg-gradient-to-r from-[#063a63] via-[#06678c] to-[#008f89] px-5 py-7 text-white sm:px-10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15">
              <Clapperboard size={30} />
            </span>
            <div>
              <p className="text-xs font-bold tracking-[.2em] text-teal-100">
                YANG TALAT HOSPITAL
              </p>
              <h1 className="mt-1 text-2xl font-black sm:text-3xl">
                จัดการสื่อประชาสัมพันธ์
              </h1>
              <p className="mt-1 text-sm text-sky-100">
                เพิ่มรูปภาพ วิดีโอ และสไลด์ข้อมูล บนจอแสดงคิว
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => void reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold hover:bg-white/25"
            >
              <RefreshCw size={17} /> รีเฟรช
            </button>
            <button
              onClick={() => void logout()}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-bold hover:bg-white/25"
            >
              <LogOut size={17} /> ออกจากระบบ
            </button>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-5 px-4 py-7 sm:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "รายการทั้งหมด", value: items.length, icon: Clapperboard },
            { label: "กำลังเผยแพร่", value: enabledCount, icon: Eye },
            {
              label: "รูปภาพ",
              value: items.filter((x) => x.type === "image").length,
              icon: FileImage,
            },
            {
              label: "วิดีโอ",
              value: items.filter((x) => x.type === "video").length,
              icon: Film,
            },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-sm font-bold">{k.label}</span>
                <k.icon size={19} className="text-sky-600" />
              </div>
              <p className="mt-3 text-3xl font-black text-[#115477]">
                {k.value}
              </p>
            </div>
          ))}
        </div>

        {/* Thai queue voice: preview locally and send to the selected display */}
        <VoiceTester />

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
          >
            <AlertCircle size={18} />
            {error}
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
          >
            <Check size={18} />
            {notice}
          </div>
        )}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2 text-sm font-extrabold text-slate-700">
            <ListFilter size={18} className="text-sky-700" /> ค้นหาและกรองสื่อ
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="relative sm:col-span-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={mediaSearch}
                onChange={(e) => setMediaSearch(e.target.value)}
                placeholder="ค้นหาชื่อสื่อหรือหมวดหมู่"
                aria-label="ค้นหาสื่อ"
                className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
            <select
              aria-label="กรองสถานะ"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="enabled">กำลังเผยแพร่</option>
              <option value="disabled">ปิดการแสดง</option>
            </select>
            <select
              aria-label="กรองจุดบริการ"
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-sky-500"
            >
              <option value="all">ทุกจุดบริการ (ไม่กรอง)</option>
              <option value="global">สื่อที่แสดงทุกจอเท่านั้น</option>
              {servicePoints.map((point) => (
                <option key={point.id} value={point.id}>
                  {point.name} (ID {point.id})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["all", "ทั้งหมด"],
                ["image", "รูปภาพ"],
                ["video", "วิดีโอ"],
                ["info", "ข้อความ"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition ${filter === key ? "bg-sky-700 text-white shadow-lg shadow-sky-500/20" : "bg-white text-slate-600 hover:bg-sky-50"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            onClick={newItem}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-700 to-teal-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-sky-500/20 hover:brightness-110"
          >
            <Plus size={20} /> เพิ่มสื่อใหม่
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            พบ {visible.length.toLocaleString("th-TH")} จาก{" "}
            {items.length.toLocaleString("th-TH")} รายการ
          </span>
          {(mediaSearch ||
            filter !== "all" ||
            statusFilter !== "all" ||
            targetFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setMediaSearch("");
                setFilter("all");
                setStatusFilter("all");
                setTargetFilter("all");
              }}
              className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
            >
              <RotateCcw size={13} /> ล้างตัวกรอง
            </button>
          )}
        </div>
        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
            <CloudUpload size={48} className="mx-auto mb-3 text-slate-300" />
            <p className="font-bold">
              {items.length
                ? "ไม่พบสื่อที่ตรงกับตัวกรอง"
                : "ยังไม่มีรายการสื่อ"}
            </p>
            <p className="mt-1 text-sm">
              {items.length
                ? "ลองเปลี่ยนตัวกรองหรือคำค้นหา"
                : "กดเพิ่มสื่อใหม่เพื่อเริ่มใช้งาน"}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((item) => {
              const index = items.findIndex((x) => x.id === item.id);
              return (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-sky-950 to-teal-700">
                    {item.type === "image" && item.src ? (
                      <img
                        key={`${item.id}-${item.src}-${mediaRevision}`}
                        src={`${item.src}${item.src.includes("?") ? "&" : "?"}rev=${mediaRevision}`}
                        alt={item.title[0]}
                        className={`h-full w-full ${item.fit === "cover" ? "object-cover" : "object-contain"}`}
                      />
                    ) : item.type === "video" && item.src ? (
                      <video
                        key={`${item.id}-${item.src}-${mediaRevision}`}
                        src={`${item.src}${item.src.includes("?") ? "&" : "?"}rev=${mediaRevision}`}
                        preload="metadata"
                        muted
                        playsInline
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <ImageIcon size={64} className="text-white/40" />
                    )}
                    {item.type === "video" && (
                      <span className="absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full bg-black/50 p-4 text-white">
                          <Film size={30} />
                        </span>
                      </span>
                    )}
                    <span
                      className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-extrabold backdrop-blur ${item.enabled ? "bg-emerald-500/90 text-white" : "bg-slate-900/80 text-white"}`}
                    >
                      {item.enabled ? "เผยแพร่อยู่" : "ปิดการแสดง"}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-bold text-white">
                      {item.type === "image"
                        ? "IMAGE"
                        : item.type === "video"
                          ? "VIDEO"
                          : "INFO"}
                    </span>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-700">
                      {getTargets(item).length === 0 ? (
                        <>
                          <Globe2 size={15} /> แสดงทุกจุดบริการ
                        </>
                      ) : (
                        <>
                          <Monitor size={15} /> เฉพาะ{" "}
                          {getTargets(item)
                            .map(
                              (id) =>
                                servicePoints.find((point) => point.id === id)
                                  ?.name ?? `ID ${id}`,
                            )
                            .join(", ")}
                        </>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-teal-600">
                        {item.category}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-lg font-black text-slate-800">
                        {item.title.join(" ")}
                      </h2>
                      <p className="mt-1 line-clamp-2 min-h-10 text-sm text-slate-500">
                        {item.detail || "ไม่มีรายละเอียดเพิ่มเติม"}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                      <span>ลำดับ {index + 1}</span>
                      <span>
                        {item.type === "video"
                          ? "เล่นจนจบ"
                          : `${item.durationMs / 1000} วินาที`}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      <button
                        disabled={working || index === 0}
                        onClick={() => void reorder(item, -1)}
                        title="เลื่อนขึ้น"
                        className="media-admin-icon"
                      >
                        <ArrowUp size={18} />
                      </button>
                      <button
                        disabled={working || index === items.length - 1}
                        onClick={() => void reorder(item, 1)}
                        title="เลื่อนลง"
                        className="media-admin-icon"
                      >
                        <ArrowDown size={18} />
                      </button>
                      <button
                        disabled={working}
                        onClick={() =>
                          void update(item, { enabled: !item.enabled })
                        }
                        title={item.enabled ? "ปิดการแสดง" : "เปิดการแสดง"}
                        className="media-admin-icon"
                      >
                        {item.enabled ? (
                          <Eye size={18} />
                        ) : (
                          <EyeOff size={18} />
                        )}
                      </button>
                      <div className="flex-1" />
                      <button
                        disabled={working}
                        onClick={() => editItem(item)}
                        className="media-admin-icon text-sky-700"
                        title="แก้ไข"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        disabled={working}
                        onClick={() => void remove(item)}
                        className="media-admin-icon text-rose-600"
                        title="ลบ"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
      {editor && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-5"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editor.id ? "แก้ไขสื่อ" : "เพิ่มสื่อใหม่"}
            className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between bg-gradient-to-r from-[#065785] to-[#0b8f86] px-5 py-4 text-white sm:px-7">
              <div>
                <p className="text-xs font-bold tracking-widest text-teal-100">
                  MEDIA MANAGEMENT
                </p>
                <h2 className="mt-1 text-xl font-black">
                  {editor.id
                    ? "แก้ไขสื่อประชาสัมพันธ์"
                    : "เพิ่มสื่อประชาสัมพันธ์"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditor(null)}
                className="rounded-xl bg-white/15 p-2 hover:bg-white/25"
                aria-label="ปิด"
              >
                <X size={22} />
              </button>
            </div>
            <form onSubmit={save} className="overflow-y-auto px-5 py-5 sm:px-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="media-admin-label">
                  ประเภทสื่อ
                  <select
                    className="media-admin-input"
                    disabled={Boolean(editor.id)}
                    value={editor.kind}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        kind: e.target.value as MediaKind,
                      })
                    }
                  >
                    <option value="image">รูปภาพ</option>
                    <option value="video">วิดีโอ</option>
                    <option value="info">ข้อความประชาสัมพันธ์</option>
                  </select>
                </label>
                <label className="media-admin-label">
                  หมวดหมู่
                  <input
                    required
                    maxLength={150}
                    className="media-admin-input"
                    value={editor.category}
                    onChange={(e) =>
                      setEditor({ ...editor, category: e.target.value })
                    }
                  />
                </label>
                <label className="media-admin-label">
                  หัวข้อบรรทัดแรก
                  <input
                    required
                    maxLength={255}
                    className="media-admin-input"
                    value={editor.title1}
                    onChange={(e) =>
                      setEditor({ ...editor, title1: e.target.value })
                    }
                  />
                </label>
                <label className="media-admin-label">
                  หัวข้อบรรทัดที่สอง
                  <input
                    maxLength={255}
                    className="media-admin-input"
                    value={editor.title2}
                    onChange={(e) =>
                      setEditor({ ...editor, title2: e.target.value })
                    }
                  />
                </label>
                <label className="media-admin-label sm:col-span-2">
                  ข้อความส่วนบน (Eyebrow)
                  <input
                    maxLength={150}
                    className="media-admin-input"
                    value={editor.eyebrow}
                    onChange={(e) =>
                      setEditor({ ...editor, eyebrow: e.target.value })
                    }
                  />
                </label>
                <label className="media-admin-label sm:col-span-2">
                  รายละเอียด
                  <textarea
                    rows={3}
                    maxLength={3000}
                    className="media-admin-input resize-y"
                    value={editor.detail}
                    onChange={(e) =>
                      setEditor({ ...editor, detail: e.target.value })
                    }
                  />
                </label>
                <label className="media-admin-label sm:col-span-2">
                  ข้อความแนะนำ (ไม่เกิน 3 บรรทัด เขียนบรรทัดละหนึ่งรายการ)
                  <textarea
                    rows={3}
                    className="media-admin-input resize-y"
                    value={editor.notes}
                    onChange={(e) =>
                      setEditor({ ...editor, notes: e.target.value })
                    }
                  />
                </label>
                {/* กำหนดพื้นที่แสดงสื่อ — ใช้กับรูปภาพ วิดีโอ และข้อความ */}
                <div className="sm:col-span-2 rounded-2xl border border-sky-100 bg-sky-50/70 p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800">
                    <Monitor size={19} className="text-sky-700" />
                    จุดบริการที่ต้องการแสดงสื่อนี้
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    เลือกแสดงทุกจอ หรือเลือกเฉพาะจุดบริการที่ต้องการ
                    (เลือกได้หลายจุด)
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-bold transition ${editor.displayScope === "all" ? "border-sky-500 bg-white text-sky-800 ring-2 ring-sky-100" : "border-slate-200 bg-white/60 text-slate-600 hover:bg-white"}`}
                    >
                      <input
                        type="radio"
                        name="mediaDisplayScope"
                        checked={editor.displayScope === "all"}
                        onChange={() =>
                          setEditor({
                            ...editor,
                            displayScope: "all",
                            servicePointIds: [],
                          })
                        }
                        className="h-4 w-4 accent-sky-700"
                      />
                      <Globe2 size={19} /> แสดงทุกจุดบริการ
                    </label>
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-bold transition ${editor.displayScope === "selected" ? "border-sky-500 bg-white text-sky-800 ring-2 ring-sky-100" : "border-slate-200 bg-white/60 text-slate-600 hover:bg-white"}`}
                    >
                      <input
                        type="radio"
                        name="mediaDisplayScope"
                        checked={editor.displayScope === "selected"}
                        onChange={() =>
                          setEditor({ ...editor, displayScope: "selected" })
                        }
                        className="h-4 w-4 accent-sky-700"
                      />
                      <Monitor size={19} /> เลือกเฉพาะจุดบริการ
                    </label>
                  </div>
                  {editor.displayScope === "selected" && (
                    <div className="mt-3 rounded-xl border border-sky-100 bg-white p-3 sm:p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-sky-800">
                          เลือกแล้ว {editor.servicePointIds.length} จุดบริการ
                        </span>
                        <div className="flex gap-3">
                          <button
                            type="button"
                            disabled={servicePoints.length === 0}
                            onClick={() =>
                              setEditor({
                                ...editor,
                                servicePointIds: servicePoints.map((p) => p.id),
                              })
                            }
                            className="text-xs font-bold text-sky-700 hover:underline disabled:opacity-40"
                          >
                            เลือกทั้งหมด
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditor({ ...editor, servicePointIds: [] })
                            }
                            className="text-xs font-bold text-slate-500 hover:underline"
                          >
                            ล้างที่เลือก
                          </button>
                        </div>
                      </div>
                      <div className="relative mt-3">
                        <Search
                          size={16}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          value={pointSearch}
                          onChange={(event) =>
                            setPointSearch(event.target.value)
                          }
                          placeholder="ค้นหาชื่อหรือรหัสจุดบริการ"
                          aria-label="ค้นหาจุดบริการ"
                          className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-sky-500"
                        />
                      </div>
                      {servicePointsLoading ? (
                        <p className="mt-3 text-sm text-slate-500">
                          กำลังโหลดรายชื่อจุดบริการ...
                        </p>
                      ) : servicePoints.length === 0 ? (
                        <p className="mt-3 text-sm text-amber-700">
                          ไม่มีรายชื่อจุดบริการ กรุณาตรวจสอบ API
                          /api/queue/service-points
                        </p>
                      ) : (
                        <div className="mt-3 grid max-h-56 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                          {servicePoints
                            .filter((point) =>
                              `${point.id} ${point.name}`
                                .toLocaleLowerCase()
                                .includes(
                                  pointSearch.trim().toLocaleLowerCase(),
                                ),
                            )
                            .map((point) => (
                              <label
                                key={point.id}
                                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${editor.servicePointIds.includes(point.id) ? "border-sky-200 bg-sky-50 text-sky-900" : "border-transparent text-slate-700 hover:bg-slate-50"}`}
                              >
                                <input
                                  type="checkbox"
                                  checked={editor.servicePointIds.includes(
                                    point.id,
                                  )}
                                  onChange={(event) => {
                                    const next = event.target.checked
                                      ? [
                                          ...new Set([
                                            ...editor.servicePointIds,
                                            point.id,
                                          ]),
                                        ]
                                      : editor.servicePointIds.filter(
                                          (id) => id !== point.id,
                                        );
                                    setEditor({
                                      ...editor,
                                      servicePointIds: next,
                                    });
                                    setError("");
                                  }}
                                  className="h-4 w-4 accent-sky-700"
                                />
                                <span className="min-w-0 break-words">
                                  {point.name}{" "}
                                  <span className="text-slate-400">
                                    #{point.id}
                                  </span>
                                </span>
                              </label>
                            ))}
                        </div>
                      )}
                      {editor.servicePointIds.length === 0 && (
                        <p className="mt-3 text-xs font-semibold text-amber-700">
                          กรุณาเลือกอย่างน้อย 1 จุด ก่อนบันทึก (ถ้าต้องการทุกจอ
                          ให้เลือก “แสดงทุกจุดบริการ”)
                        </p>
                      )}
                    </div>
                  )}
                  {servicePointError && (
                    <p className="mt-2 text-xs text-amber-700">
                      โหลดจุดบริการไม่สำเร็จ: {servicePointError}
                    </p>
                  )}
                </div>

                {editor.kind !== "info" && (
                  <label className="media-admin-label sm:col-span-2">
                    {editor.id
                      ? "เปลี่ยนไฟล์สื่อ (ไม่บังคับ)"
                      : "อัปโหลดไฟล์สื่อ"}
                    <div className="mt-1 flex items-center gap-3 rounded-xl border-2 border-dashed border-sky-200 bg-sky-50 p-4">
                      <CloudUpload
                        size={26}
                        className="shrink-0 text-sky-600"
                      />
                      <div className="min-w-0">
                        <input
                          type="file"
                          accept={
                            editor.kind === "image"
                              ? "image/jpeg,image/png,image/webp"
                              : "video/mp4,video/webm"
                          }
                          disabled={working}
                          onChange={(e) => {
                            const selected = e.target.files?.[0] ?? null;
                            if (!selected) {
                              if (editor.id) setReplaceFile(null);
                              else setFile(null);
                              return;
                            }
                            const validationError = validateSelectedMedia(
                              selected,
                              editor.kind,
                            );
                            if (validationError) {
                              setError(validationError);
                              e.target.value = "";
                              if (editor.id) setReplaceFile(null);
                              else setFile(null);
                              return;
                            }
                            setError("");
                            if (editor.id) setReplaceFile(selected);
                            else setFile(selected);
                          }}
                          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:font-bold file:text-sky-700"
                        />
                        <p className="mt-1 text-xs font-normal text-slate-500">
                          {editor.kind === "image"
                            ? "JPG, PNG, WebP ไม่เกิน 15 MB"
                            : "MP4, WebM ไม่เกิน 1 GB"}
                        </p>
                        {localPreview && (
                          <div className="mt-3 aspect-video max-h-52 w-full overflow-hidden rounded-xl bg-slate-900">
                            {editor.kind === "image" ? (
                              <img
                                src={localPreview}
                                alt="ตัวอย่างรูปภาพก่อนบันทึก"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <video
                                src={localPreview}
                                controls
                                preload="metadata"
                                className="h-full w-full object-contain"
                              />
                            )}
                          </div>
                        )}
                        {(editor.id ? replaceFile : file) && (
                          <p className="mt-1 break-all text-xs font-semibold text-teal-700">
                            ไฟล์ที่เลือก:{" "}
                            {(editor.id ? replaceFile : file)?.name}
                            {" · "}
                            {(
                              ((editor.id ? replaceFile : file)?.size ?? 0) /
                              (1024 * 1024)
                            ).toFixed(1)}{" "}
                            MB
                          </p>
                        )}
                        {working && (editor.id ? replaceFile : file) && (
                          <p
                            role="status"
                            className="mt-2 text-xs font-semibold text-sky-700"
                          >
                            กำลังส่งไฟล์ไปยังเซิร์ฟเวอร์ กรุณาอย่าปิดหน้าต่าง
                          </p>
                        )}
                      </div>
                    </div>
                  </label>
                )}
                <label className="media-admin-label">
                  เวลาสไลด์ (วินาที)
                  <input
                    type="number"
                    min={3}
                    max={300}
                    step={1}
                    disabled={editor.kind === "video"}
                    className="media-admin-input disabled:bg-slate-100"
                    value={editor.durationSeconds}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        durationSeconds: Number(e.target.value),
                      })
                    }
                  />
                </label>
                <label className="media-admin-label">
                  ลำดับการแสดง
                  <input
                    type="number"
                    min={0}
                    max={1000000}
                    className="media-admin-input"
                    value={editor.sortOrder}
                    onChange={(e) =>
                      setEditor({
                        ...editor,
                        sortOrder: Number(e.target.value),
                      })
                    }
                  />
                </label>
                {editor.kind !== "info" && (
                  <label className="media-admin-label">
                    ขนาดภาพ / วิดีโอ
                    <select
                      className="media-admin-input"
                      value={editor.fit}
                      onChange={(e) =>
                        setEditor({
                          ...editor,
                          fit: e.target.value as Editor["fit"],
                        })
                      }
                    >
                      <option value="contain">เต็มภาพ ไม่ตัดขอบ</option>
                      <option value="cover">เต็มกรอบ อาจตัดขอบ</option>
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-3 self-end rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-emerald-600"
                    checked={editor.enabled}
                    onChange={(e) =>
                      setEditor({ ...editor, enabled: e.target.checked })
                    }
                  />{" "}
                  เปิดแสดงบนจอคิว
                </label>
              </div>
              {error && (
                <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">
                  {error}
                </p>
              )}
              <div className="sticky bottom-0 -mx-5 mt-6 flex justify-end gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:-mx-7 sm:px-7">
                <button
                  type="button"
                  disabled={working}
                  onClick={() => setEditor(null)}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 font-bold text-slate-600 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={
                    working ||
                    (editor.displayScope === "selected" &&
                      editor.servicePointIds.length === 0)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-700 to-teal-600 px-6 py-2.5 font-bold text-white hover:brightness-110 disabled:opacity-60"
                >
                  {working ? (
                    <LoaderCircle size={19} className="animate-spin" />
                  ) : (
                    <Save size={19} />
                  )}{" "}
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

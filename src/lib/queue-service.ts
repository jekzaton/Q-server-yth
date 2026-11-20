import "server-only";

import { sql } from "drizzle-orm";
import { getHosDb, getQueueDb } from "@/lib/db";
import type {
  CurrentQueueResponse,
  QueueItem,
  ServicePoint,
  VisitInfo,
} from "@/lib/types";

export const isDemo = () => process.env.QUEUE_DEMO_MODE === "true";

type QueueRow = {
  queue_number: string | number | null;
  room_name: string | null;
  service_point_name: string | null;
  called_at: string | null;
};

function rowsOf<T>(result: unknown): T[] {
  // Drizzle MySQL's raw execute() returns the mysql2 [rows, fields] tuple.
  return (result as [T[], unknown])[0];
}

function mapQueue(row: QueueRow): QueueItem {
  return {
    queueNumber: String(row.queue_number ?? "—"),
    roomName: row.room_name?.trim() || "รอระบุห้องตรวจ",
    servicePointName: row.service_point_name?.trim() || "จุดบริการ",
    calledAt: String(row.called_at ?? ""),
  };
}

const DEMO_POINTS: ServicePoint[] = [
  { id: "1", name: "ห้องตรวจผู้ป่วยนอก OPD" },
  { id: "2", name: "ห้องตรวจอายุรกรรม" },
  { id: "3", name: "ห้องตรวจศัลยกรรม" },
];

// Avoid repeating the same service-point SELECT on every 6-second TV refresh.
let servicePointCache: { rows: ServicePoint[]; until: number } | null = null;
let servicePointFetch: Promise<ServicePoint[]> | null = null;

export async function getServicePoints(): Promise<ServicePoint[]> {
  if (isDemo()) return DEMO_POINTS;
  if (servicePointCache && servicePointCache.until > Date.now())
    return servicePointCache.rows;
  if (servicePointFetch) return servicePointFetch;

  servicePointFetch = (async () => {
    const result = await getQueueDb().execute(sql`
      SELECT service_point_id AS id, service_point_name AS name
      FROM q4u_service_points
      ORDER BY service_point_id ASC
      LIMIT 100
    `);
    const rows = rowsOf<{ id: string | number; name: string }>(result).map(
      (row) => ({
        id: String(row.id),
        name: String(row.name),
      }),
    );
    servicePointCache = { rows, until: Date.now() + 60_000 };
    return rows;
  })().finally(() => {
    servicePointFetch = null;
  });

  return servicePointFetch;
}

export async function getCurrentQueue(
  servicePointId: string,
): Promise<CurrentQueueResponse> {
  // โหมดสาธิต
  if (isDemo()) {
    const point =
      DEMO_POINTS.find((x) => x.id === servicePointId) ?? DEMO_POINTS[0];

    const n = 127 + (Math.floor(Date.now() / 180_000) % 8);

    const recent: QueueItem[] = Array.from({ length: 5 }, (_, index) => ({
      queueNumber: `A${String(n - index).padStart(3, "0")}`,
      roomName: `ห้องตรวจ ${["03", "01", "04", "02", "05"][index]}`,
      servicePointName: point.name,
      calledAt: new Date(Date.now() - index * 180_000).toISOString(),
    }));

    return {
      servicePointId,
      servicePointName: point.name,
      current: recent[0] ?? null,
      recent,
      fetchedAt: new Date().toISOString(),
      demo: true,
    };
  }

  // ตรวจสอบ servicePointId
  if (!/^\d+$/.test(servicePointId)) {
    throw new Error("Service Point ID ไม่ถูกต้อง");
  }

  const db = getQueueDb();

  // ดึงข้อมูลตามสถานะที่ระบบ Q4U เดิมใช้
  // ยังไม่กรองวันที่ เพื่อเทียบผลกับระบบเก่าก่อน
  const result = await db.execute(sql`
    SELECT
      q.queue_id,
      q.queue_number,
      sp.service_point_name,
      sr.room_name,
      DATE_FORMAT(
        COALESCE(g.update_date, q.date_update),
        '%Y-%m-%d %H:%i:%s'
      ) AS called_at

    FROM q4u_queue q

    LEFT JOIN q4u_queue_group_detail g
      ON q.queue_id = g.queue_id

    LEFT JOIN q4u_service_points sp
      ON q.service_point_id = sp.service_point_id

    LEFT JOIN q4u_service_rooms sr
      ON g.room_id = sr.room_id

    WHERE q.service_point_id = ${servicePointId}
      AND q.is_completed = 'Y'

    ORDER BY
      COALESCE(g.update_date, q.date_update) DESC,
      q.queue_id DESC

    LIMIT 30
  `);

  type QueueDbRow = QueueRow & {
    queue_id: string | number;
  };

  const rows = rowsOf<QueueDbRow>(result);

  // ป้องกันรายการ JOIN ซ้ำ
  const seen = new Set<string>();
  const recent: QueueItem[] = [];

  for (const row of rows) {
    const queueId = String(row.queue_id);

    if (seen.has(queueId)) continue;

    seen.add(queueId);

    recent.push(mapQueue(row));

    if (recent.length >= 5) break;
  }

  // อ่านชื่อจุดบริการ
  const points = await getServicePoints();

  const point = points.find((item) => item.id === servicePointId);

  const servicePointName =
    point?.name ?? recent[0]?.servicePointName ?? `จุดบริการ ${servicePointId}`;

  return {
    servicePointId,
    servicePointName,
    current: recent[0] ?? null,
    recent,
    fetchedAt: new Date().toISOString(),
    demo: false,
  };
}

export async function getVisitByVn(vn: string): Promise<VisitInfo | null> {
  if (isDemo()) return null;

  const result = await getHosDb().execute(sql`
    SELECT
      o.vn,
      o.oqueue AS queue_number,
      k.opd_qs_room_id AS room_id,
      CONCAT(COALESCE(pt.pname, ''), COALESCE(pt.fname, ''), ' ', COALESCE(pt.lname, '')) AS patient_name,
      o.hn,
      DATE_FORMAT(o.vstdate, '%Y-%m-%d') AS visit_date
    FROM ovst o
    LEFT JOIN kskdepartment k ON o.cur_dep = k.depcode
    LEFT JOIN patient pt ON o.hn = pt.hn
    WHERE o.vn = ${vn}
    LIMIT 1
  `);

  const row = rowsOf<{
    vn: string;
    queue_number: string | number | null;
    room_id: string | number | null;
    patient_name: string | null;
    hn: string;
    visit_date: string;
  }>(result)[0];

  if (!row) return null;
  return {
    vn: String(row.vn),
    queueNumber: String(row.queue_number ?? ""),
    roomId: row.room_id == null ? null : String(row.room_id),
    patientName: row.patient_name || "",
    hn: String(row.hn),
    visitDate: String(row.visit_date),
  };
}

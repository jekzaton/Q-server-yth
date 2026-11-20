import "server-only";
import mysql from "mysql2/promise";
import { drizzle } from "drizzle-orm/mysql2";

const globalForMedia = globalThis as unknown as { queueMediaPool?: mysql.Pool };
const pool =
  globalForMedia.queueMediaPool ??
  mysql.createPool({
    host: process.env.MEDIA_DB_HOST || "127.0.0.1",
    port: Number(process.env.MEDIA_DB_PORT || 3306),
    user: process.env.MEDIA_DB_USER,
    password: process.env.MEDIA_DB_PASSWORD,
    database: process.env.MEDIA_DB_NAME || "yth_queue_media",
    charset: "utf8mb4",
    connectionLimit: 5,
    waitForConnections: true,
  });
if (process.env.NODE_ENV !== "production") globalForMedia.queueMediaPool = pool;
export const mediaDb = drizzle(pool);

import "server-only";

import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

type DbKind = "HOSXP" | "QUEUE";

function createReadOnlyDatabase(kind: DbKind) {
  const host = process.env[`${kind}_DB_HOST`];
  const user = process.env[`${kind}_DB_USER`];
  const database = process.env[`${kind}_DB_NAME`];
  const password = process.env[`${kind}_DB_PASSWORD`];

  if (!host || !user || !database || password === undefined) {
    throw new Error(`Missing ${kind} database configuration`);
  }

  const port = Number(process.env[`${kind}_DB_PORT`] || 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid ${kind} port`);
  }

  const pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    // Client speaks UTF-8; MySQL converts the TIS-620 table text in results.
    charset: "UTF8MB4_UNICODE_CI",
    timezone: "+07:00",
    connectionLimit: 4,
    maxIdle: 4,
    idleTimeout: 60_000,
    waitForConnections: true,
    queueLimit: 20,
    connectTimeout: 5_000,
    enableKeepAlive: true,
    namedPlaceholders: false,
    multipleStatements: false,
  });

  return drizzle({ client: pool });
}

type ReadDatabase = ReturnType<typeof createReadOnlyDatabase>;

const cached = globalThis as typeof globalThis & {
  __ythHosDb?: ReadDatabase;
  __ythQueueDb?: ReadDatabase;
};

export function getHosDb() {
  cached.__ythHosDb ??= createReadOnlyDatabase("HOSXP");
  return cached.__ythHosDb;
}

export function getQueueDb() {
  cached.__ythQueueDb ??= createReadOnlyDatabase("QUEUE");
  return cached.__ythQueueDb;
}

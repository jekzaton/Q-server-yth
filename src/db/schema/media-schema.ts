import {
  mysqlTable,
  varchar,
  int,
  boolean,
  text,
  timestamp,
} from "drizzle-orm/mysql-core";

export const mediaItems = mysqlTable("queue_media_items", {
  id: varchar("id", { length: 36 }).primaryKey(),

  kind: varchar("kind", { length: 12 }).notNull(),

  category: varchar("category", { length: 150 })
    .notNull()
    .default("ประชาสัมพันธ์"),

  eyebrow: varchar("eyebrow", { length: 150 })
    .notNull()
    .default("HEALTH EDUCATION"),

  title1: varchar("title1", { length: 255 }).notNull(),

  title2: varchar("title2", { length: 255 }).notNull().default(""),

  detail: text("detail").notNull(),

  notesJson: text("notes_json").notNull(),

  // [] = แสดงทุกจุดบริการ
  // ["103","113"] = แสดงเฉพาะจุดที่เลือก
  servicePointIdsJson: text("service_point_ids_json").notNull(),

  fileName: varchar("file_name", { length: 100 }),

  originalName: varchar("original_name", {
    length: 255,
  }),

  durationMs: int("duration_ms").notNull().default(12000),

  sortOrder: int("sort_order").notNull().default(0),

  enabled: boolean("enabled").notNull().default(true),

  fit: varchar("fit", { length: 10 }).notNull().default("contain"),

  createdAt: timestamp("created_at").notNull().defaultNow(),

  updatedAt: timestamp("updated_at").notNull().defaultNow().onUpdateNow(),
});

export type MediaRow = typeof mediaItems.$inferSelect;
export type NewMediaRow = typeof mediaItems.$inferInsert;

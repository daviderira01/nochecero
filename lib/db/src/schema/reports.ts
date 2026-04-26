import { pgTable, text, serial, integer, numeric, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const incidentTypeEnum = pgEnum("incident_type", [
  "homicide",
  "massacre",
  "explosive",
  "drone_attack",
  "armed_confrontation",
  "kidnapping",
  "extortion",
  "infrastructure_attack",
  "armed_strike",
  "displacement",
]);

export const reportStatusEnum = pgEnum("report_status", [
  "pending",
  "verified",
  "rejected",
  "archived",
]);

export const verificationLevelEnum = pgEnum("verification_level", [
  "verified_citizen",
  "verified_journalist",
  "official_source",
  "anonymous",
]);

export const reportsTable = pgTable("reports", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  incidentType: incidentTypeEnum("incident_type").notNull(),
  lat: numeric("lat", { precision: 10, scale: 7 }).notNull(),
  lng: numeric("lng", { precision: 10, scale: 7 }).notNull(),
  locationName: text("location_name"),
  status: reportStatusEnum("status").notNull().default("pending"),
  verificationLevel: verificationLevelEnum("verification_level").notNull().default("anonymous"),
  reporterName: text("reporter_name").notNull(),
  reporterId: text("reporter_id"),
  upvotes: integer("upvotes").notNull().default(0),
  mediaUrls: text("media_urls").array().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertReportSchema = createInsertSchema(reportsTable).omit({
  id: true,
  upvotes: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertReport = z.infer<typeof insertReportSchema>;
export type Report = typeof reportsTable.$inferSelect;

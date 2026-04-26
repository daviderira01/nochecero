import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const intelTable = pgTable("intel", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  source: text("source").notNull(),
  verified: boolean("verified").notNull().default(false),
  credibilityScore: integer("credibility_score").notNull().default(50),
  submitterId: text("submitter_id"),
  submitterName: text("submitter_name").notNull(),
  tags: text("tags").array().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertIntelSchema = createInsertSchema(intelTable).omit({
  id: true,
  credibilityScore: true,
  createdAt: true,
});

export type InsertIntel = z.infer<typeof insertIntelSchema>;
export type Intel = typeof intelTable.$inferSelect;
